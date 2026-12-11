import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  MapPin,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { useDeviceLocation } from '../../context/LocationContext';
import { useNetworkStatus } from '../../context/NetworkContext';
import { filterNearbyPlaceSlides } from '../../utils/nearbyPlaces';

const DEFAULT_SLIDES = [
  {
    id: 'all-india-network',
    badge: 'All-India Rail Network',
    shortLabel: 'All India',
    title: '374+ Indian Trains Across North, South, East & West',
    subtitle:
      'Vande Bharat, Rajdhani, Shatabdi, Duronto, Garib Rath, Humsafar & regional Locals with AI Voice-Over in 15 languages.',
    image: '/images/real-train-passengers.jpg',
    gradient: 'from-indigo-900/90 via-purple-900/75 to-cyan-900/85',
    badgeClass: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50',
    ctaLabel: 'Search All India Trains',
    ctaTo: '/',
  },
  {
    id: 'delhi-ncr',
    badge: 'Delhi · New Delhi & NCR',
    shortLabel: 'Delhi',
    title: 'Delhi — Rajdhani, Shatabdi, Metro & Old Delhi Bazaars',
    subtitle:
      'New Delhi (NDLS), Hazrat Nizamuddin, Anand Vihar & Old Delhi — Khari Baoli dry fruits, Dilli Haat & Diwali offers.',
    image: '/images/products/coffee-spices.jpg',
    gradient: 'from-amber-800/85 via-red-900/75 to-indigo-950/85',
    badgeClass: 'bg-amber-400/25 text-amber-200 border-amber-300/50',
    ctaLabel: 'Explore Delhi',
    ctaTo: '/explore?q=Delhi',
    quickStates: ['Delhi'],
  },
  {
    id: 'bihar-network',
    badge: 'Bihar · Patna, Darbhanga & Gaya',
    shortLabel: 'Bihar',
    title: 'Bihar — Sampoorna Kranti, Amrit Bharat & Madhubani Art',
    subtitle:
      'Patna Jn, Rajendra Nagar, Muzaffarpur, Darbhanga & Gaya — Litti Chokha, Silao Khaja, Bhagalpuri Silk & Chhath offers.',
    image: '/images/real-patna-station.jpg',
    gradient: 'from-rose-800/85 via-orange-900/75 to-indigo-950/85',
    badgeClass: 'bg-rose-400/25 text-rose-200 border-rose-300/50',
    ctaLabel: 'Explore Bihar',
    ctaTo: '/explore?q=Bihar',
    quickStates: ['Bihar'],
  },
  {
    id: 'north-india-states',
    badge: 'North India States',
    shortLabel: 'North India',
    title: 'Delhi · Uttar Pradesh · Punjab · Haryana · Uttarakhand · Himachal · J&K · Chandigarh',
    subtitle:
      'Golden Temple Mail, Varanasi Vande Bharat, Dehradun Shatabdi, Kalka–Shimla & Himsagar Express across every North India state.',
    image: '/images/products/brass-pearls.jpg',
    gradient: 'from-indigo-800/85 via-sky-900/80 to-teal-900/85',
    badgeClass: 'bg-sky-400/25 text-sky-200 border-sky-300/50',
    ctaLabel: 'Explore Uttar Pradesh',
    ctaTo: '/explore?q=Uttar%20Pradesh',
    quickStates: [
      'Delhi',
      'Uttar Pradesh',
      'Punjab',
      'Haryana',
      'Uttarakhand',
      'Himachal Pradesh',
      'Jammu & Kashmir',
      'Chandigarh',
    ],
  },
  {
    id: 'west-india-states',
    badge: 'West India States',
    shortLabel: 'West India',
    title: 'Rajasthan · Gujarat · Maharashtra · Goa',
    subtitle:
      'Mumbai–Ahmedabad Tejas, Jaipur Superfast, Pune EMU Locals, Konkan Kanya, Blue Pottery, Kutch Embroidery & Kolhapuri Craft.',
    image: '/images/products/textile-leather.jpg',
    gradient: 'from-orange-800/85 via-pink-900/75 to-purple-950/85',
    badgeClass: 'bg-orange-400/25 text-orange-200 border-orange-300/50',
    ctaLabel: 'Explore Gujarat',
    ctaTo: '/explore?q=Gujarat',
    quickStates: ['Rajasthan', 'Gujarat', 'Maharashtra', 'Goa'],
  },
  {
    id: 'rajasthan-jaipur',
    badge: 'Rajasthan · Jaipur, Udaipur & Jodhpur',
    shortLabel: 'Rajasthan',
    title: 'Rajasthan — Mewar, Mandore Express & Jaipur Blue Pottery',
    subtitle:
      'Jaipur, Jodhpur, Udaipur, Ajmer, Kota & Bikaner rail routes with Dal Baati Churma, Bandhani & Pushkar Fair offers.',
    image: '/images/products/pottery-stone.jpg',
    gradient: 'from-blue-800/85 via-indigo-900/80 to-pink-950/85',
    badgeClass: 'bg-sky-400/25 text-sky-200 border-sky-300/50',
    ctaLabel: 'Explore Rajasthan',
    ctaTo: '/explore?q=Rajasthan',
  },
  {
    id: 'odisha-districts',
    badge: 'Odisha · All 30 Districts',
    shortLabel: 'Odisha',
    title: 'Odisha — Puri, Bhubaneswar, Koraput & Pattachitra Craft',
    subtitle:
      'Rajya Rani, Hirakhand, Tapaswini & Vande Bharat routes with Chhena Poda, Sambalpuri Ikat & Rath Yatra offers.',
    image: '/images/products/folk-art.jpg',
    gradient: 'from-amber-800/85 via-rose-900/75 to-indigo-950/85',
    badgeClass: 'bg-amber-400/25 text-amber-200 border-amber-300/50',
    ctaLabel: 'Explore Odisha',
    ctaTo: '/explore?q=Odisha',
  },
  {
    id: 'andhra-network',
    badge: 'Andhra Pradesh · 26 Districts',
    shortLabel: 'Andhra Pradesh',
    title: '147+ Andhra Express, 38 Local MEMU & Rayalaseema Trains',
    subtitle:
      'Visakhapatnam, Vijayawada, Tirupati, Kakinada & Kurnool — featuring Araku Coffee, Kondapalli Toys & Sankranti offers.',
    image: '/images/products/wood-toys.jpg',
    gradient: 'from-fuchsia-800/85 via-indigo-900/80 to-emerald-900/80',
    badgeClass: 'bg-pink-500/25 text-pink-200 border-pink-400/50',
    ctaLabel: 'Explore Andhra Pradesh',
    ctaTo: '/explore?q=Andhra%20Pradesh',
  },
  {
    id: 'metro-bus-transit',
    badge: 'Metro Rail · AC & Non-AC Buses',
    shortLabel: 'Metro & Bus',
    title: 'Live Metro Station Map, QR Tickets & AC/Non-AC Bus Booking',
    subtitle:
      'Find your nearest Metro in 8 cities, generate QR tickets, and book APSRTC, OSRTC, MSRTC & Volvo AC/Non-AC buses.',
    image: '/images/real-indian-metro.jpg',
    gradient: 'from-cyan-800/85 via-indigo-900/80 to-fuchsia-900/85',
    badgeClass: 'bg-cyan-400/25 text-cyan-200 border-cyan-300/50',
    ctaLabel: 'Open Metro & Bus Booking',
    ctaTo: '/metro',
  },
  {
    id: 'all-state-festivals',
    badge: 'All 31 States · 15%–30% OFF',
    shortLabel: 'Festivals',
    title: 'Famous State Festivals & Special Travel Discounts',
    subtitle:
      'Diwali, Chhath Puja, Sankranti, Rath Yatra, Garba, Pushkar, Baisakhi & Bihu codes for Buses, Hotels, Food & Pro.',
    image: '/images/real-shatabdi-interior.jpg',
    gradient: 'from-rose-800/85 via-amber-800/75 to-indigo-950/85',
    badgeClass: 'bg-amber-400/25 text-amber-200 border-amber-300/50',
    ctaLabel: 'Claim Festival Discounts',
    ctaTo: '/festivals',
  },
];

export function HighlightCarousel({ slides = DEFAULT_SLIDES, compact = false }) {
  const {
    locationEnabled,
    coords,
    locating,
    locationMessage,
    turnOnLocation,
    turnOffLocation,
  } = useDeviceLocation();
  const { liteMode } = useNetworkStatus();

  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  const visibleSlides = useMemo(() => {
    if (locationEnabled && coords) {
      const nearby = filterNearbyPlaceSlides(coords, 350, 4);
      if (nearby.length > 0) return nearby;
    }
    return slides;
  }, [locationEnabled, coords, slides]);

  const isNearbyMode = Boolean(locationEnabled && coords);

  useEffect(() => {
    setActiveIndex(0);
  }, [isNearbyMode, visibleSlides.length]);

  useEffect(() => {
    if (!autoPlay || visibleSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % visibleSlides.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [autoPlay, visibleSlides.length]);

  const current = visibleSlides[activeIndex] || visibleSlides[0];

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + visibleSlides.length) % visibleSlides.length);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % visibleSlides.length);
  }

  return (
    <section
      aria-label="Featured RailSaathi Highlights Carousel"
      className="relative overflow-hidden rounded-2xl border border-indigo-400/35 shadow-xl shadow-indigo-950/40"
    >
      <div
        className={`relative w-full ${
          compact ? 'min-h-[205px] sm:min-h-[230px]' : 'min-h-[235px] sm:min-h-[265px]'
        }`}
      >
        {!liteMode && (
          <img
            key={current.id}
            src={current.image}
            alt={current.title}
            decoding="async"
            fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
            className="absolute inset-0 h-full w-full object-cover object-center transition-all duration-500"
          />
        )}
        <div
          className={`absolute inset-0 bg-gradient-to-r ${current.gradient} ${
            liteMode ? 'opacity-100' : 'opacity-60'
          } transition-all duration-500`}
        />

        <div className="relative z-10 flex h-full flex-col justify-between gap-3.5 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold backdrop-blur-sm ${current.badgeClass}`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {current.badge}
              </span>
              {isNearbyMode && current.distanceKm !== undefined && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-500/25 px-2.5 py-1 text-[11px] font-extrabold text-emerald-100 backdrop-blur-sm tabular-nums">
                  <MapPin className="h-3 w-3" />
                  {current.distanceKm} km from you · Nearby Only
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={locating}
                onClick={() => (isNearbyMode ? turnOffLocation() : turnOnLocation())}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-extrabold backdrop-blur-sm transition ${
                  isNearbyMode
                    ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                    : 'border-amber-300/60 bg-black/45 text-amber-200 hover:bg-black/70'
                }`}
              >
                <LocateFixed className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
                {locating
                  ? 'Locating...'
                  : isNearbyMode
                  ? 'Nearby On (Show All)'
                  : 'Turn On Location'}
              </button>
              <button
                type="button"
                onClick={() => setAutoPlay((p) => !p)}
                aria-label={autoPlay ? 'Pause carousel' : 'Play carousel'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm hover:bg-black/55"
              >
                {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm hover:bg-black/55"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm hover:bg-black/55"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-w-3xl space-y-1.5">
            <h2 className="text-lg font-extrabold tracking-tight text-gradient-aurora sm:text-2xl">
              {current.title}
            </h2>
            <p className="text-xs leading-relaxed text-slate-100/90 sm:text-sm">
              {current.subtitle}
            </p>
            {!isNearbyMode && locationMessage && (
              <p className="text-[11px] text-amber-200/90">{locationMessage}</p>
            )}

            {current.quickStates?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {current.quickStates.map((stName) => (
                  <Link
                    key={stName}
                    to={`/explore?q=${encodeURIComponent(stName)}`}
                    className="rounded-full border border-white/25 bg-black/45 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 hover:border-amber-300 hover:bg-black/70"
                  >
                    {stName}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Link
              to={current.ctaTo}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-pink-400 to-cyan-300 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md transition hover:brightness-110 sm:text-sm"
            >
              {current.ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>

            <div className="flex flex-wrap items-center gap-1.5">
              {visibleSlides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${slide.badge}`}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition-all ${
                    idx === activeIndex
                      ? 'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-slate-950 shadow'
                      : 'border border-white/25 bg-black/35 text-slate-200 hover:bg-black/55'
                  }`}
                >
                  {slide.shortLabel || idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
