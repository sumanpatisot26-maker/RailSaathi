import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_META = [
  {
    match: (p) => p === '/',
    title: 'RailSaathi (Rail Saathi) — Indian Train Tracker, PNR & Booking | Suman Pati',
    description:
      'Independent Indian train travel companion created by Suman Pati. Check 10-digit PNR status, track 374+ express and local trains live, book demo train tickets, explore station food, hotels, metro, and AC/Sleeper waiting halls.',
  },
  {
    match: (p) => p.startsWith('/book-train') || p === '/book',
    title: 'Book Indian Train Tickets (Demo Simulator) — RailSaathi',
    description:
      'Search 374+ Indian Railways trains across 1A, 2A, 3A, 3E, SL, CC, EC & 2S classes, select quotas (General, Tatkal, Ladies, Senior Citizen) and berths, and generate an instant 10-digit demo PNR.',
  },
  {
    match: (p) => p.startsWith('/pnr'),
    title: 'Check 10-Digit PNR Status & Berth Details — RailSaathi',
    description:
      'Check live CNF, RAC & WL PNR status, confirmation probability, coach number, berth type, and chart preparation on RailSaathi.',
  },
  {
    match: (p) => p.startsWith('/tracking'),
    title: 'Live Train Running Status & Station Timeline — RailSaathi',
    description:
      'Track Indian Railways express, Rajdhani, Shatabdi, Vande Bharat, and local trains live with station-by-station arrivals, platforms, and delay status.',
  },
  {
    match: (p) => p.startsWith('/map'),
    title: 'Interactive Indian Train Route Map — RailSaathi',
    description:
      'View live Indian train routes, intermediate junctions, and coordinates on an interactive OpenStreetMap map.',
  },
  {
    match: (p) => p.startsWith('/seats'),
    title: 'Train Coach Layout & Seat / Berth Map Viewer — RailSaathi',
    description:
      'Inspect 1A, 2A, 3A, Sleeper (SL) and Chair Car (CC) coach seating charts and locate Lower, Middle, Upper, Side Lower & Window seats.',
  },
  {
    match: (p) => p.startsWith('/food'),
    title: 'Order Train Food Delivered to Your Seat — RailSaathi',
    description:
      'Browse pure-veg and regional meals by railway station along your train route and place demo food-on-track orders.',
  },
  {
    match: (p) => p.startsWith('/waiting-hall'),
    title: 'AC & Sleeper Station Waiting Hall Pass by PNR — RailSaathi',
    description:
      'Verify your 10-digit PNR to access AC Executive Waiting Halls (free with AC PNR or ₹50 SL upgrade) and free Sleeper Waiting Halls across major Indian stations.',
  },
  {
    match: (p) => p.startsWith('/hotels'),
    title: 'Station Hotels, Train Dormitories & Waiting Halls — RailSaathi',
    description:
      'Compare affordable hotels near Indian railway stations, retiring dormitories (12h/24h slots), and PNR waiting hall passes.',
  },
  {
    match: (p) => p.startsWith('/explore'),
    title: 'Explore Local Station Food, Crafts & State Specialties — RailSaathi',
    description:
      'Discover famous regional foods, textiles, handicrafts, and local station specialties near your current GPS location or across Indian states.',
  },
  {
    match: (p) => p.startsWith('/festivals'),
    title: 'All-State Indian Festivals & Travel Discount Codes — RailSaathi',
    description:
      'Browse major festivals across all 31 Indian states and unlock promo discount codes for train tickets, buses, hotels, and station meals.',
  },
  {
    match: (p) => p.startsWith('/metro'),
    title: 'Nearby Metro Station Map & QR Ticket Booking — RailSaathi',
    description:
      'Find your nearest Metro station in major Indian cities using GPS, view metro line maps, and book demo QR metro passes.',
  },
  {
    match: (p) => p.startsWith('/bus'),
    title: 'AC & Non-AC Bus Ticket Booking Near Stations — RailSaathi',
    description:
      'Search and book AC Volvo, Sleeper, and Non-AC state transport buses connecting major Indian railway junctions.',
  },
  {
    match: (p) => p.startsWith('/senior-assist'),
    title: 'Senior Citizen & Old-Age Station Vehicle Booking — RailSaathi',
    description:
      'Book battery-operated buggies, golf carts, and wheelchair assistance directly at Indian railway station platforms.',
  },
  {
    match: (p) => p.startsWith('/download'),
    title: 'Download RailSaathi App for macOS & Android — RailSaathi',
    description:
      'Install RailSaathi on Android Mobile or download the RailSaathi macOS launcher app for quick offline-resilient access.',
  },
  {
    match: (p) => p.startsWith('/emergency'),
    title: 'Railway Emergency SOS, 139 RailMadad & Hospital Finder — RailSaathi',
    description:
      'Instant access to 112 National Emergency, 139 RailMadad, RPF police posts, and hospitals near major Indian railway stations.',
  },
  {
    match: (p) => p.startsWith('/account'),
    title: 'RailSaathi Account, Saved Trips & Pro Membership — RailSaathi',
    description:
      'Manage saved PNR trips, booking history, and RailSaathi Pro plans.',
  },
];

function upsertMetaTag(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function SeoHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const matched = ROUTE_META.find((r) => r.match(pathname)) || ROUTE_META[0];
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const canonicalUrl = `${origin}${pathname}`;

    document.title = matched.title;
    upsertMetaTag('name', 'description', matched.description);
    upsertMetaTag('property', 'og:title', matched.title);
    upsertMetaTag('property', 'og:description', matched.description);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('name', 'twitter:title', matched.title);
    upsertMetaTag('name', 'twitter:description', matched.description);
    upsertCanonical(canonicalUrl);

    const gscToken = import.meta.env.VITE_GSC_VERIFICATION;
    if (gscToken) {
      upsertMetaTag('name', 'google-site-verification', String(gscToken));
    }
  }, [pathname]);

  return null;
}
