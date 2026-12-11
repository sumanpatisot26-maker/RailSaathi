import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Crown,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../../api/apiClient';
import { DemoBadge } from '../ui/DemoBadge';
import { ErrorState, LoadingCard } from '../ui/StateViews';

export function ProPlansPanel({ user, onPlanUpdated, initialPromo = '' }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedPlanId, setSelectedPlanId] = useState('PRO_MONTHLY');
  const [paymentMethod, setPaymentMethod] = useState('SIMULATED_UPI');
  const [upiId, setUpiId] = useState('');
  const [promoCode, setPromoCode] = useState(initialPromo);
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [promoMessage, setPromoMessage] = useState('');
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeError, setUpgradeError] = useState('');
  const [upgradeResult, setUpgradeResult] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest('/api/monetization/dashboard');
      setDashboard(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const validatePromo = useCallback(async (codeToCheck, planIdToCheck) => {
    const clean = String(codeToCheck || '').trim().toUpperCase();
    if (!clean) {
      setAppliedOffer(null);
      setPromoMessage('');
      return;
    }
    const base = planIdToCheck === 'PRO_YEARLY' ? 399 : 49;
    try {
      const res = await apiRequest('/api/festivals/validate', {
        method: 'POST',
        body: JSON.stringify({ promoCode: clean, baseAmount: base }),
      });
      setAppliedOffer(res.offer);
      setPromoMessage(
        `${res.offer.festivalName}: ${res.offer.discountPercent}% OFF (-₹${res.offer.discountAmount})`
      );
    } catch (err) {
      setAppliedOffer(null);
      setPromoMessage(err.message || 'Invalid coupon code.');
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (promoCode) {
      validatePromo(promoCode, selectedPlanId);
    }
  }, [promoCode, selectedPlanId, validatePromo]);

  async function handleUpgrade(e) {
    e.preventDefault();
    setUpgrading(true);
    setUpgradeError('');
    setUpgradeResult(null);
    try {
      const res = await apiRequest('/api/monetization/upgrade', {
        method: 'POST',
        body: JSON.stringify({
          planId: selectedPlanId,
          paymentMethod,
          upiId: upiId.trim(),
          promoCode: promoCode.trim(),
        }),
      });
      setUpgradeResult(res);
      if (onPlanUpdated && res.user) {
        onPlanUpdated(res.user);
      }
      await loadDashboard();
    } catch (err) {
      setUpgradeError(err.message || 'Could not process plan upgrade.');
    } finally {
      setUpgrading(false);
    }
  }

  if (loading) return <LoadingCard lines={5} />;
  if (error) {
    return (
      <ErrorState
        code={error.code}
        message={error.message}
        onRetry={loadDashboard}
      />
    );
  }

  const plans = dashboard?.plans || [];
  const summary = dashboard?.summary || {};
  const transactions = dashboard?.recentTransactions || [];
  const currentPlan = user?.plan || 'FREE';

  return (
    <div className="space-y-5">
      {upgradeResult && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-4 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-extrabold text-emerald-200">
              <CheckCircle2 className="h-5 w-5" />
              {upgradeResult.plan?.name} Activated!
            </p>
            <DemoBadge label={upgradeResult.dataLabel || 'Demo Checkout'} />
          </div>
          <p className="mt-1 text-xs text-slate-200 tabular-nums">
            Transaction ID: <strong className="text-white">{upgradeResult.transaction?.transactionId}</strong> ·
            Paid ₹{upgradeResult.plan?.priceInr} · Platform convenience fees are now ₹0!
          </p>
        </div>
      )}

      {/* Pro Membership Plans & Checkout */}
      <section className="glass-colorful rounded-2xl border border-amber-400/35 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-gradient-aurora sm:text-lg">
              <Crown className="h-5 w-5 text-amber-300" />
              RailSaathi Pro Plans &amp; Instant Checkout
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Users can unlock Pro perks on login, or generate platform fees &amp; affiliate shares on every booking.
            </p>
          </div>
          <DemoBadge label={dashboard?.dataLabel || 'Demo Checkout'} />
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = currentPlan === plan.id;
            const isSelected = selectedPlanId === plan.id;
            const isPaid = plan.priceInr > 0;
            return (
              <div
                key={plan.id}
                onClick={() => isPaid && setSelectedPlanId(plan.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  isCurrent
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : isPaid && isSelected
                    ? 'cursor-pointer border-amber-400 bg-indigo-950/80 ring-2 ring-pink-400/50'
                    : isPaid
                    ? 'cursor-pointer border-indigo-400/30 bg-[#0e1033]/75 hover:border-amber-400/50'
                    : 'border-slate-700/80 bg-[#0B1120]/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                      {isCurrent ? 'Active Plan' : plan.badge}
                    </span>
                    <span className="text-lg font-extrabold text-amber-300 tabular-nums">
                      ₹{plan.priceInr}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-white">{plan.name}</h3>
                  <p className="text-[11px] text-slate-400">{plan.billingCycle}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-200">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isPaid && (
                  <button
                    type="button"
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`mt-4 w-full rounded-lg py-2 text-xs font-extrabold transition ${
                      isCurrent
                        ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : isSelected
                        ? 'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-slate-950'
                        : 'border border-indigo-400/40 bg-indigo-900/40 text-slate-100'
                    }`}
                  >
                    {isCurrent ? 'Currently Active' : isSelected ? 'Selected for Checkout' : `Select ₹${plan.priceInr}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleUpgrade}
          className="rounded-xl border border-indigo-400/30 bg-black/30 p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-200">
              Complete Plan Payment ({selectedPlanId === 'PRO_YEARLY' ? '₹399 / year' : '₹49 / month'})
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Razorpay-ready checkout
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('SIMULATED_UPI')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                  paymentMethod === 'SIMULATED_UPI'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-[#0B1120] text-slate-300'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                UPI (Demo)
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('SIMULATED_CARD')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                  paymentMethod === 'SIMULATED_CARD'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-[#0B1120] text-slate-300'
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                Card (Demo)
              </button>
            </div>

            {paymentMethod === 'SIMULATED_UPI' && (
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="Optional UPI ID (e.g. name@upi)"
                className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-xs font-semibold text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="Festival promo code (e.g. RATHYATRA25, SANKRANTI20)"
              className="min-h-[40px] flex-1 rounded-xl border border-pink-400/35 bg-[#0B1120] px-3 text-xs font-bold tracking-wider text-amber-200 placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => validatePromo(promoCode, selectedPlanId)}
              className="min-h-[40px] rounded-xl border border-pink-400/45 bg-pink-500/20 px-3.5 text-xs font-extrabold text-pink-200 hover:bg-pink-500/30"
            >
              Apply Code
            </button>
          </div>
          {promoMessage && (
            <p
              className={`text-xs font-semibold ${
                appliedOffer ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {promoMessage}
            </p>
          )}

          {upgradeError && (
            <p className="text-xs font-semibold text-rose-400" role="alert">
              {upgradeError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">
              No real money is charged in Demo mode. Add <code className="text-amber-300">RAZORPAY_KEY_ID</code> to go live.
            </p>
            <button
              type="submit"
              disabled={upgrading}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 px-5 text-xs font-extrabold text-slate-950 shadow hover:brightness-110 disabled:opacity-50"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              {upgrading
                ? 'Processing...'
                : `Pay ₹${
                    appliedOffer
                      ? appliedOffer.finalBaseAmount
                      : selectedPlanId === 'PRO_YEARLY'
                      ? '399'
                      : '49'
                  } & Activate Pro`}
            </button>
          </div>
        </form>
      </section>

      {/* Creator Earnings & Usage Revenue Ledger */}
      <section className="glass-colorful rounded-2xl border border-emerald-400/35 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-gradient-emerald sm:text-lg">
              <TrendingUp className="h-5 w-5 text-emerald-300" />
              Creator Earnings Dashboard ({dashboard?.creatorName || 'Suman Pati'})
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Live revenue ledger from Pro sign-ups, Food/Dormitory commissions &amp; signed-in AI Voice usage.
            </p>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Ledger
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
          <div className="rounded-xl border border-emerald-400/30 bg-black/30 p-3">
            <p className="text-[11px] font-semibold text-slate-400">Total Revenue</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-300">
              ₹{summary.totalEarningsInr ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-amber-400/30 bg-black/30 p-3">
            <p className="text-[11px] font-semibold text-slate-400">Pro Subscriptions</p>
            <p className="mt-1 text-xl font-extrabold text-amber-300">
              ₹{summary.subscriptionEarningsInr ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-cyan-400/30 bg-black/30 p-3">
            <p className="text-[11px] font-semibold text-slate-400">Food &amp; Stay Fees</p>
            <p className="mt-1 text-xl font-extrabold text-cyan-300">
              ₹{summary.commissionEarningsInr ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-pink-400/30 bg-black/30 p-3">
            <p className="text-[11px] font-semibold text-slate-400">Users / Pro</p>
            <p className="mt-1 text-xl font-extrabold text-pink-300">
              {summary.totalUsers ?? 0} / {summary.proUsers ?? 0} Pro
            </p>
          </div>
        </div>

        {transactions.length === 0 ? (
          <p className="rounded-xl border border-slate-800 bg-black/25 p-3.5 text-xs text-slate-300">
            No transactions yet — upgrade a plan above, play AI Voice-Over while signed in, or place a food/dormitory booking to watch revenue appear here!
          </p>
        ) : (
          <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {transactions.map((tx) => (
              <li
                key={tx.transactionId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-black/30 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-amber-300 tabular-nums">
                      {tx.transactionId}
                    </span>
                    <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
                      {tx.eventType}
                    </span>
                    <span className="text-slate-300 font-semibold">{tx.userName}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{tx.description}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-sm font-extrabold text-emerald-300">
                    +₹{tx.creatorEarningInr}
                  </p>
                  <p className="text-[10px] text-slate-400">{tx.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
