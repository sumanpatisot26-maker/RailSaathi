import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Accessibility,
  Armchair,
  BedDouble,
  Bus,
  Compass,
  Download,
  Home,
  Map,
  Navigation,
  PartyPopper,
  Siren,
  TicketCheck,
  TrainFront,
  User,
  UtensilsCrossed,
  WifiOff,
  Zap,
} from 'lucide-react';
import { Logo } from './Logo';
import { DemoBadge } from '../ui/DemoBadge';
import { useAuth } from '../../context/AuthContext';
import { useNetworkStatus } from '../../context/NetworkContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', desktopLabel: 'Home & Search', icon: Home },
  { to: '/book-train', label: 'Book', desktopLabel: 'Book Train Ticket', icon: TicketCheck },
  { to: '/pnr', label: 'PNR', desktopLabel: 'PNR Status', icon: TicketCheck },
  { to: '/tracking', label: 'Track', desktopLabel: 'Live Tracking', icon: Navigation },
  { to: '/map', label: 'Map', desktopLabel: 'Route Map', icon: Map },
  { to: '/seats', label: 'Seats', desktopLabel: 'Seat & Coach View', icon: Armchair },
  { to: '/food', label: 'Food', desktopLabel: 'Train Food', icon: UtensilsCrossed },
  { to: '/hotels', label: 'Hotels', desktopLabel: 'Station Hotels', icon: BedDouble },
];

const EXTRA_DESKTOP_ITEMS = [
  { to: '/explore', label: 'Local', desktopLabel: 'Local Food & Products', icon: Compass },
  { to: '/waiting-hall', label: 'Waiting Hall', desktopLabel: 'AC / Sleeper Waiting Hall', icon: TicketCheck },
  { to: '/festivals', label: 'Festivals', desktopLabel: 'Festivals & Discounts', icon: PartyPopper },
  { to: '/metro', label: 'Metro', desktopLabel: 'Metro Location & QR', icon: TrainFront },
  { to: '/bus', label: 'Bus', desktopLabel: 'Bus (AC & Non-AC)', icon: Bus },
  { to: '/senior-assist', label: 'Senior', desktopLabel: 'Old-Age Station Vehicle', icon: Accessibility },
  { to: '/download', label: 'Get App', desktopLabel: 'Get App (Mac & Android)', icon: Download },
];

export function AppShell({ children }) {
  const { user } = useAuth();
  const {
    effectiveType,
    liteMode,
    toggleLiteMode,
    servingCachedData,
  } = useNetworkStatus();
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-transparent text-slate-100 pb-24 md:pb-10 lg:pb-10">
      {/* Ambient Colourful Aurora Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-fuchsia-600/20 blur-3xl" />
        <div className="absolute top-1/4 -right-24 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute bottom-10 left-1/3 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl" />
      </div>

      {/* Desktop / Mac Left Sidebar (lg+) */}
      <aside
        aria-label="Desktop sidebar navigation"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-indigo-400/25 lg:bg-[#110e30]/85 lg:backdrop-blur-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <Link to="/" className="focus:outline-none">
            <Logo size={36} />
          </Link>
        </div>

        <div className="px-5 pt-3 space-y-2">
          <DemoBadge className="w-full justify-center py-1" />
          <button
            type="button"
            onClick={toggleLiteMode}
            title="Switch between Full Mode and 2G Low-Network Lite Mode (skips images & increases cache)"
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition ${
              liteMode
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-700 bg-[#0B1120]/80 text-slate-300 hover:border-amber-400'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {liteMode
              ? `2G Lite Mode ON (${effectiveType.toUpperCase()})`
              : `Data Saver: Off (${effectiveType.toUpperCase()})`}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {[...NAV_ITEMS, ...EXTRA_DESKTOP_ITEMS].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-500/25 via-pink-500/20 to-cyan-500/20 text-amber-200 border border-amber-400/40 shadow-sm'
                      : 'text-slate-200 hover:bg-indigo-900/45 hover:text-white border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.desktopLabel}</span>
              </NavLink>
            );
          })}

          <div className="pt-3">
            <NavLink
              to="/emergency"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-bold transition-colors ${
                  isActive
                    ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                }`
              }
            >
              <Siren className="h-4 w-4 shrink-0" />
              <span>Emergency SOS</span>
            </NavLink>
          </div>
        </nav>

        <div className="border-t border-slate-800/90 p-3">
          <NavLink
            to="/account"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl border p-3 transition ${
                isActive
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-slate-800 bg-[#0B1120]/70 hover:border-slate-700'
              }`
            }
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-xs font-extrabold text-amber-300">
              {user ? user.name.slice(0, 2).toUpperCase() : <User className="h-4 w-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-bold text-slate-100">
                <span className="truncate">{user ? user.name : 'RailSaathi Account'}</span>
                {user?.isPro && (
                  <span className="shrink-0 rounded bg-gradient-to-r from-amber-300 to-pink-400 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                    PRO
                  </span>
                )}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {user ? user.email : 'Log in · Saved trips & Pro'}
              </p>
            </div>
          </NavLink>
        </div>
      </aside>

      {/* Mobile & Tablet Sticky Header (< lg) */}
      <header className="sticky top-0 z-30 border-b border-indigo-400/25 bg-[#120f35]/85 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3.5 py-3 sm:px-5">
          <Link to="/" className="focus:outline-none">
            <Logo size={32} />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <DemoBadge className="hidden sm:inline-flex" />
            <Link
              to="/senior-assist"
              title="Old-Age & Senior Citizen Station Vehicle"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/25 md:hidden"
            >
              <Accessibility className="h-3.5 w-3.5" />
              <span>Senior</span>
            </Link>
            <Link
              to="/festivals"
              title="All-State Festivals & Discounts"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-pink-400/40 bg-pink-500/15 px-2 py-1 text-[11px] font-extrabold text-pink-200 hover:bg-pink-500/25 md:hidden"
            >
              <PartyPopper className="h-3.5 w-3.5" />
              <span>Offers</span>
            </Link>
            <Link
              to="/metro"
              title="Metro Location, QR Ticket & AC/Non-AC Buses"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 text-[11px] font-extrabold text-cyan-200 hover:bg-cyan-500/25 md:hidden"
            >
              <TrainFront className="h-3.5 w-3.5" />
              <span>Metro/Bus</span>
            </Link>
            <Link
              to="/explore"
              title="Local Food, Clothes & Products"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-300 hover:bg-amber-500/25 md:hidden"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Local</span>
            </Link>
            <Link
              to="/emergency"
              title="Emergency & Nearby Help Centers"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-xs font-extrabold text-rose-300 hover:bg-rose-500/25"
            >
              <Siren className="h-3.5 w-3.5" />
              <span>SOS</span>
            </Link>
            <button
              type="button"
              onClick={toggleLiteMode}
              title="Toggle 2G Low-Network Lite Mode"
              className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-extrabold transition ${
                liteMode
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-800/80 text-slate-300'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{liteMode ? '2G Lite' : 'Lite'}</span>
            </button>
            <Link
              to="/download"
              title="Download / Install on macOS & Android"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 text-xs font-extrabold text-cyan-200 hover:bg-cyan-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Get App</span>
            </Link>
            <Link
              to="/account"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 sm:px-3 py-1 text-xs font-bold text-slate-100 hover:border-amber-400"
            >
              <User className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden xs:inline sm:inline">
                {user ? user.name.split(' ')[0] : 'Account'}
              </span>
            </Link>
          </div>
        </div>

        {/* Tablet Secondary Horizontal Nav Bar (md to lg) */}
        <nav
          aria-label="Tablet navigation"
          className="hidden md:flex lg:hidden mx-auto max-w-4xl items-center gap-1 overflow-x-auto border-t border-slate-800/70 px-5 py-2"
        >
          {[...NAV_ITEMS, ...EXTRA_DESKTOP_ITEMS].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {isOffline && (
          <div className="border-t border-amber-500/35 bg-amber-950/75 px-4 py-2 text-center text-xs font-medium text-amber-100">
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5" />
              You are offline — saved train, PNR, metro &amp; festival data remains accessible.
            </span>
          </div>
        )}
      </header>

      {/* Main Content Shell across Mobile, Tablet & Mac */}
      <div className="lg:pl-64">
        {isOffline && (
          <div className="hidden lg:block border-b border-amber-500/35 bg-amber-950/75 px-4 py-2 text-center text-xs font-medium text-amber-100">
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5" />
              You are offline — saved train, PNR, metro &amp; festival data remains accessible.
            </span>
          </div>
        )}

        <main className="mx-auto max-w-4xl px-3.5 pt-4 sm:px-5 sm:pt-5 lg:max-w-6xl lg:px-8 lg:pt-7">
          {children}
        </main>

        <footer className="mx-auto mt-10 max-w-4xl px-4 pb-4 text-center text-xs text-slate-400 space-y-1.5 lg:max-w-6xl lg:px-8">
          <p className="text-sm font-extrabold text-gradient-aurora">
            Created by Suman Pati
          </p>
          <p className="text-slate-400/80">
            RailSaathi is an independent travel companion, not affiliated with IRCTC or
            Indian Railways.
          </p>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-indigo-400/25 bg-[#120f35]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-8">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold transition-colors ${
                    isActive ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
