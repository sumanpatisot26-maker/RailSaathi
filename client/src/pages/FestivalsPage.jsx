import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bus,
  Check,
  Compass,
  Copy,
  Crown,
  Hotel,
  PartyPopper,
  Percent,
  Search,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';

const REGIONS = ['ALL', 'South', 'East', 'North', 'West', 'Central', 'North-East'];

export function FestivalsPage() {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('ALL');
  const [festivals, setFestivals] = useState([]);
  const [catalogSize, setCatalogSize] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');

  const loadFestivals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('q', query.trim());
      qs.set('region', region);
      const res = await apiRequest(`/api/festivals?${qs.toString()}`);
      setFestivals(res.festivals || []);
      setCatalogSize(res.catalogSize ?? (res.festivals?.length || 0));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [query, region]);

  useEffect(() => {
    loadFestivals();
  }, [loadFestivals]);

  function handleCopyCode(code) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? '' : prev));
    }, 1800);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <DemoBadge label="Festival Offers · Demo" />
      </div>

      <section className="glass-colorful rounded-2xl border border-pink-400/35 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-gradient-aurora sm:text-2xl">
              <PartyPopper className="h-6 w-6 text-amber-300" />
              Famous Festivals of All Indian States &amp; Travel Discounts
            </h1>
            <p className="mt-1 text-xs text-cyan-100/90 sm:text-sm">
              Celebrate across all {catalogSize || 31} Indian states &amp; territories! Copy any state
              festival promo code for instant <strong className="text-amber-300">15%–30% OFF</strong> on
              Bus Tickets, Hotels &amp; Dorms, Train Food, and RailSaathi Pro.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-200 tabular-nums">
            <Percent className="h-3.5 w-3.5" />
            {festivals.length} Active Offers
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search state, festival, or code (e.g. Odisha, Sankranti, Rath Yatra, Onam, Bihu)"
            className="min-h-[46px] w-full rounded-xl border border-indigo-400/35 bg-[#0B1120] pl-10 pr-4 text-sm font-semibold text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {REGIONS.map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => setRegion(reg)}
              className={`rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                region === reg
                  ? 'border-amber-300 bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-slate-950'
                  : 'border-indigo-400/30 bg-black/30 text-slate-200 hover:border-amber-400/50'
              }`}
            >
              {reg === 'ALL' ? `All States (${catalogSize || 31})` : reg}
            </button>
          ))}
        </div>
      </section>

      {loading && <LoadingCard lines={6} />}
      {!loading && error && (
        <ErrorState code={error.code} message={error.message} onRetry={loadFestivals} />
      )}

      {!loading && !error && festivals.length === 0 && (
        <EmptyState
          icon={PartyPopper}
          title="No matching state festival found"
          description="Try searching another state name or switching back to All States."
        />
      )}

      {!loading && !error && festivals.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {festivals.map((fest) => {
            const isCopied = copiedCode === fest.couponCode;
            return (
              <article
                key={fest.id}
                className="glass-colorful flex flex-col justify-between rounded-2xl border border-indigo-400/30 p-4 space-y-3.5 transition hover:border-amber-400/55"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-cyan-200">
                      {fest.state} · {fest.region}
                    </span>
                    <span className="rounded-full border border-pink-400/40 bg-pink-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-200 tabular-nums">
                      {fest.discountPercent}% OFF
                    </span>
                  </div>

                  <h2 className="text-base font-extrabold text-gradient-sunset">
                    {fest.festivalName}
                  </h2>

                  <p className="text-[11px] font-semibold text-amber-200/90">
                    Season: {fest.season}
                  </p>

                  <p className="text-xs leading-relaxed text-slate-200/90">
                    {fest.highlights}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-amber-400/60 bg-black/35 px-3 py-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Festival Promo Code
                      </p>
                      <p className="text-sm font-extrabold tracking-wider text-amber-300 tabular-nums">
                        {fest.couponCode}
                      </p>
                      <p className="text-[10px] text-emerald-300 tabular-nums">
                        Save {fest.discountPercent}% (up to ₹{fest.maxDiscountInr})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(fest.couponCode)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/20 px-2.5 text-xs font-extrabold text-amber-200 hover:bg-amber-500/30"
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {isCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <Link
                      to={`/bus?promo=${encodeURIComponent(fest.couponCode)}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25"
                    >
                      <Bus className="h-3 w-3" />
                      Bus Offer
                    </Link>
                    <Link
                      to={`/account?tab=plans&promo=${encodeURIComponent(fest.couponCode)}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 py-1.5 text-[11px] font-bold text-fuchsia-200 hover:bg-fuchsia-500/25"
                    >
                      <Crown className="h-3 w-3" />
                      Pro Offer
                    </Link>
                    <Link
                      to={`/hotels?station=${encodeURIComponent(fest.stationCode)}&promo=${encodeURIComponent(fest.couponCode)}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <Hotel className="h-3 w-3" />
                      Stay / Dorm
                    </Link>
                    <Link
                      to={`/explore?q=${encodeURIComponent(fest.state)}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25"
                    >
                      <Compass className="h-3 w-3" />
                      Trains &amp; Food
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="rounded-xl border border-indigo-400/25 bg-black/30 p-3.5 text-center text-xs text-slate-300">
        <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
        Enter any festival code above on <strong>Pro Checkout</strong>, <strong>Bus Booking</strong>,{' '}
        <strong>Hotels &amp; Dormitories</strong>, or <strong>Train Food</strong> for instant demo savings.
      </div>
    </div>
  );
}
