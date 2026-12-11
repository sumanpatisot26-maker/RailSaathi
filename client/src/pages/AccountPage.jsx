import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Bookmark,
  Crown,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { ProPlansPanel } from '../components/account/ProPlansPanel';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';
import { StatusPill } from '../components/ui/StatusPill';

export function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, authLoading, isAuthenticated, login, signup, logout, updateUser } =
    useAuth();

  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const initialTab = searchParams.get('tab') === 'plans' ? 'plans' : 'trips';
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'plans' || tabParam === 'trips' || tabParam === 'history') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);
  const [trips, setTrips] = useState([]);
  const [foodOrders, setFoodOrders] = useState([]);
  const [hotelBookings, setHotelBookings] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);

  const [quickPnr, setQuickPnr] = useState('');
  const [savingPnr, setSavingPnr] = useState(false);
  const [savePnrError, setSavePnrError] = useState('');

  const loadAccountData = useCallback(async () => {
    if (!isAuthenticated) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [tripsRes, historyRes] = await Promise.all([
        apiRequest('/api/auth/trips'),
        apiRequest('/api/auth/history'),
      ]);
      setTrips(tripsRes.trips || []);
      setFoodOrders(historyRes.foodOrders || []);
      setHotelBookings(historyRes.hotelBookings || []);
    } catch (err) {
      setDataError(err);
    } finally {
      setDataLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError('');
    try {
      if (authMode === 'signup') {
        await signup({ name, email, phone, password });
      } else {
        await login({ email, password });
      }
      setPassword('');
    } catch (err) {
      setFormError(err.message || 'Authentication failed.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleQuickSaveTrip(e) {
    e.preventDefault();
    const cleaned = quickPnr.replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleaned)) {
      setSavePnrError('Enter a valid 10-digit demo PNR (e.g. 4218593041).');
      return;
    }
    setSavingPnr(true);
    setSavePnrError('');
    try {
      await apiRequest('/api/auth/trips', {
        method: 'POST',
        body: JSON.stringify({ pnr: cleaned }),
      });
      setQuickPnr('');
      loadAccountData();
    } catch (err) {
      setSavePnrError(err.message || 'Could not save PNR.');
    } finally {
      setSavingPnr(false);
    }
  }

  async function handleDeleteTrip(tripId) {
    try {
      await apiRequest(`/api/auth/trips/${encodeURIComponent(tripId)}`, {
        method: 'DELETE',
      });
      setTrips((prev) => prev.filter((t) => String(t._id) !== String(tripId)));
    } catch {
      // Ignore delete error gracefully
    }
  }

  if (authLoading) {
    return (
      <div className="space-y-4">
        <LoadingCard lines={4} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-5">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <section className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-[#131C31] p-5 shadow-lg shadow-black/25">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-50">RailSaathi Account</h1>
              <p className="text-xs text-slate-400">
                Save PNR trips and view your food &amp; hotel order history
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-[#0B1120] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setFormError('');
              }}
              className={`min-h-[42px] rounded-lg text-sm font-bold transition ${
                authMode === 'login'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setFormError('');
              }}
              className={`min-h-[42px] rounded-lg text-sm font-bold transition ${
                authMode === 'signup'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              Sign Up
            </button>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              RailSaathi is independent. Create a separate RailSaathi password —{' '}
              <strong>never enter your IRCTC password here</strong>.
            </span>
          </div>

          <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3.5">
            {authMode === 'signup' && (
              <>
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1 block text-xs font-medium text-slate-400"
                  >
                    Full Name *
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Priya Nair"
                    className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-phone"
                    className="mb-1 block text-xs font-medium text-slate-400"
                  >
                    Mobile Number (Optional)
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="10-digit mobile"
                    className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Email Address *
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                RailSaathi Password * (min 6 characters)
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B1120] pl-3.5 pr-11 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-100"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-rose-400" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={formSubmitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {formSubmitting
                ? 'Please wait...'
                : authMode === 'signup'
                ? 'Create RailSaathi Account'
                : 'Log In'}
            </button>
          </form>

          <div className="mt-4 rounded-xl border border-amber-400/30 bg-gradient-to-r from-indigo-950/70 via-purple-950/60 to-cyan-950/70 p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-extrabold text-amber-200">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              Upgrade inside your account — RailSaathi Pro (₹49/mo · ₹399/yr)
            </p>
            <p className="mt-1 text-slate-300">
              Log in or create an account to unlock ₹0 convenience fees on food &amp; train dormitories, unlimited AI Voice-Over, and access the Creator Earnings ledger.
            </p>
          </div>
        </section>
      </div>
    );
  }

  const totalHistory = foodOrders.length + hotelBookings.length;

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
        <button
          type="button"
          onClick={logout}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log Out
        </button>
      </div>

      <section className="glass-colorful rounded-2xl border border-indigo-400/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-pink-500 to-cyan-400 text-lg font-extrabold text-slate-950">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-slate-50">{user.name}</h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                    user.isPro
                      ? 'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-slate-950'
                      : 'border border-slate-600 bg-slate-800/80 text-slate-300'
                  }`}
                >
                  <Crown className="h-3 w-3" />
                  {user.isPro ? `PRO · ${user.plan === 'PRO_YEARLY' ? 'Yearly' : 'Monthly'}` : 'FREE Plan'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {user.email}
                {user.phone ? ` · ${user.phone}` : ''}
              </p>
            </div>
          </div>

          {!user.isPro && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('plans');
                setSearchParams({ tab: 'plans' });
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 px-3.5 text-xs font-extrabold text-slate-950 shadow hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Go Pro ₹49/mo
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-[#0B1120] p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('trips');
              setSearchParams({});
            }}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition sm:text-sm ${
              activeTab === 'trips'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            Saved Trips ({trips.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('history');
              setSearchParams({ tab: 'history' });
            }}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition sm:text-sm ${
              activeTab === 'history'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            Orders ({totalHistory})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('plans');
              setSearchParams({ tab: 'plans' });
            }}
            className={`min-h-[42px] rounded-lg text-xs font-bold transition sm:text-sm ${
              activeTab === 'plans'
                ? 'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-slate-950'
                : 'text-amber-300 hover:text-amber-200'
            }`}
          >
            Pro &amp; Earnings
          </button>
        </div>
      </section>

      {dataLoading && <LoadingCard lines={4} />}

      {!dataLoading && dataError && (
        <ErrorState
          code={dataError.code}
          message={dataError.message}
          onRetry={loadAccountData}
        />
      )}

      {!dataLoading && !dataError && activeTab === 'plans' && (
        <ProPlansPanel
          user={user}
          onPlanUpdated={updateUser}
          initialPromo={searchParams.get('promo') || ''}
        />
      )}

      {!dataLoading && !dataError && activeTab === 'trips' && (
        <section className="space-y-4">
          <form
            onSubmit={handleQuickSaveTrip}
            className="flex flex-col gap-2.5 rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:flex-row"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={quickPnr}
              onChange={(e) => {
                setQuickPnr(e.target.value.replace(/\D/g, '').slice(0, 10));
                if (savePnrError) setSavePnrError('');
              }}
              placeholder="Save a 10-digit PNR (e.g. 4218593041)"
              className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-[#0B1120] px-3.5 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
            />
            <button
              type="submit"
              disabled={savingPnr}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {savingPnr ? 'Saving...' : 'Save PNR Trip'}
            </button>
          </form>

          {savePnrError && (
            <p className="text-xs font-semibold text-rose-400" role="alert">
              {savePnrError}
            </p>
          )}

          {trips.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved trips yet"
              description="Save any PNR from the PNR Status page or enter a demo PNR above."
              action={
                <Link
                  to="/pnr/4218593041"
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/25"
                >
                  Open Sample PNR (4218593041)
                </Link>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {trips.map((trip) => (
                <article
                  key={trip._id || trip.pnr}
                  className="rounded-2xl border border-slate-800 bg-[#131C31] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-400 tabular-nums">
                          PNR {trip.pnr}
                        </span>
                        {trip.currentStatus && (
                          <StatusPill status={trip.currentStatus} />
                        )}
                      </div>
                      <h3 className="mt-1 font-bold text-slate-100">
                        {trip.trainNumber} · {trip.trainName}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {trip.boardingStation.code} → {trip.destinationStation.code} ·{' '}
                        {trip.journeyDate}
                        {trip.coach && trip.coach !== '--'
                          ? ` · ${trip.coach}/${trip.berthNumber} (${trip.berthType})`
                          : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteTrip(trip._id)}
                      aria-label={`Remove saved trip ${trip.pnr}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      to={`/pnr/${trip.pnr}`}
                      className="rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400"
                    >
                      PNR Details
                    </Link>
                    <Link
                      to={`/tracking/${trip.trainNumber}`}
                      className="rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-semibold text-sky-300 hover:border-sky-400"
                    >
                      Track Train
                    </Link>
                    {trip.coach && trip.coach !== '--' && trip.berthNumber && (
                      <Link
                        to={`/seats?class=${encodeURIComponent(
                          trip.travelClass
                        )}&coach=${encodeURIComponent(
                          trip.coach
                        )}&berth=${encodeURIComponent(trip.berthNumber)}`}
                        className="rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-semibold text-amber-300 hover:border-amber-400"
                      >
                        Seat View
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {!dataLoading && !dataError && activeTab === 'history' && (
        <section className="space-y-4">
          {totalHistory === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No food or hotel orders yet"
              description="Orders you place for your train seat or hotel booking requests near your destination will appear here."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    to="/food"
                    className="rounded-xl bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-300"
                  >
                    Browse Train Food
                  </Link>
                  <Link
                    to="/hotels"
                    className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200"
                  >
                    Browse Hotels
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
              {foodOrders.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 space-y-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                    <UtensilsCrossed className="h-4 w-4 text-amber-400" />
                    Food Orders ({foodOrders.length})
                  </h2>
                  {foodOrders.map((ord) => (
                    <div
                      key={ord.orderCode}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-100 tabular-nums">
                          {ord.orderCode} · {ord.restaurantName}
                        </p>
                        <p className="mt-0.5 text-slate-400 tabular-nums">
                          {ord.stationName} ({ord.stationCode}) · Coach {ord.coach}, Seat{' '}
                          {ord.seatNumber}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-bold text-amber-300">₹{ord.totalAmount}</p>
                        <p className="text-[11px] text-emerald-300">
                          {ord.paymentStatus === 'SIMULATED_PAID'
                            ? 'Simulated Paid'
                            : ord.orderStatus}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {hotelBookings.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 space-y-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                    <BedDouble className="h-4 w-4 text-amber-400" />
                    Hotel Booking Requests ({hotelBookings.length})
                  </h2>
                  {hotelBookings.map((b) => (
                    <div
                      key={b.bookingCode}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-100 tabular-nums">
                          {b.bookingCode} · {b.hotelName}
                        </p>
                        <p className="mt-0.5 text-slate-400 tabular-nums">
                          {b.stationName} ({b.stationCode}) · {b.checkInDate} →{' '}
                          {b.checkOutDate}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-bold text-amber-300">
                          ₹{b.estimatedTotal.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[11px] text-emerald-300">{b.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
