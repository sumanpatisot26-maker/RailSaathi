import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { NetworkProvider } from './context/NetworkContext';
import { AppShell } from './components/layout/AppShell';
import { RouteErrorBoundary } from './components/ui/ErrorBoundary';
import { SeoHead } from './components/seo/SeoHead';

// Core daily rail tabs bundled cleanly upfront so PNR, Track, Book, Seats, Food, and Hotels never fail with ChunkLoadError on tab switches
import { HomePage } from './pages/HomePage';
import { PnrStatusPage } from './pages/PnrStatusPage';
import { TrackingPage } from './pages/TrackingPage';
import { BookTrainPage } from './pages/BookTrainPage';
import { SeatViewPage } from './pages/SeatViewPage';
import { FoodPage } from './pages/FoodPage';
import { HotelsPage } from './pages/HotelsPage';

function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (err) {
      await new Promise((r) => setTimeout(r, 350));
      return importer().catch(() => {
        throw err;
      });
    }
  });
}

const MapPage = lazyWithRetry(() =>
  import('./pages/MapPage').then((m) => ({ default: m.MapPage }))
);
const AccountPage = lazyWithRetry(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const EmergencyPage = lazyWithRetry(() =>
  import('./pages/EmergencyPage').then((m) => ({ default: m.EmergencyPage }))
);
const LocalGuidePage = lazyWithRetry(() =>
  import('./pages/LocalGuidePage').then((m) => ({ default: m.LocalGuidePage }))
);
const TransitPage = lazyWithRetry(() =>
  import('./pages/TransitPage').then((m) => ({ default: m.TransitPage }))
);
const FestivalsPage = lazyWithRetry(() =>
  import('./pages/FestivalsPage').then((m) => ({ default: m.FestivalsPage }))
);
const SeniorVehiclePage = lazyWithRetry(() =>
  import('./pages/SeniorVehiclePage').then((m) => ({ default: m.SeniorVehiclePage }))
);
const DownloadAppPage = lazyWithRetry(() =>
  import('./pages/DownloadAppPage').then((m) => ({ default: m.DownloadAppPage }))
);

function RouteFallback() {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#131C31]/75 p-6 text-center text-sm text-slate-300">
      Loading RailSaathi view...
    </div>
  );
}

function RoutedContent() {
  const location = useLocation();
  return (
    <RouteErrorBoundary resetKey={location.pathname}>
      <SeoHead />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/book-train" element={<BookTrainPage />} />
          <Route path="/book" element={<BookTrainPage />} />
          <Route path="/pnr" element={<PnrStatusPage />} />
          <Route path="/pnr/:pnr" element={<PnrStatusPage />} />
          <Route path="/tracking" element={<TrackingPage />} />
          <Route path="/tracking/:trainNumber" element={<TrackingPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/map/:trainNumber" element={<MapPage />} />
          <Route path="/seats" element={<SeatViewPage />} />
          <Route path="/food" element={<FoodPage />} />
          <Route path="/hotels" element={<HotelsPage initialStayType="ALL" />} />
          <Route path="/waiting-hall" element={<HotelsPage initialStayType="WAITING_HALL" />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/emergency" element={<EmergencyPage />} />
          <Route path="/explore" element={<LocalGuidePage />} />
          <Route path="/metro" element={<TransitPage initialTab="metro" />} />
          <Route path="/bus" element={<TransitPage initialTab="bus" />} />
          <Route path="/transit" element={<TransitPage initialTab="metro" />} />
          <Route path="/festivals" element={<FestivalsPage />} />
          <Route path="/senior-assist" element={<SeniorVehiclePage />} />
          <Route path="/download" element={<DownloadAppPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}

export function App() {
  return (
    <NetworkProvider>
      <AuthProvider>
        <LocationProvider>
          <BrowserRouter>
            <AppShell>
              <RoutedContent />
            </AppShell>
          </BrowserRouter>
        </LocationProvider>
      </AuthProvider>
    </NetworkProvider>
  );
}

export default App;
