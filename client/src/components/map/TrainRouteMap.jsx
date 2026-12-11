import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2, Navigation } from 'lucide-react';
import { DemoBadge } from '../ui/DemoBadge';
import { addResilientTileLayer } from '../../utils/mapTiles';

function createTrainIcon(trainNumber) {
  return L.divIcon({
    className: 'railsaathi-train-pin',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -20],
    html: `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;width:44px;height:44px;">
        <span style="position:absolute;inset:2px;border-radius:9999px;background:rgba(245,158,11,0.28);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
        <div style="position:relative;display:flex;align-items:center;justify-content:center;padding:4px 8px;border-radius:9999px;background:#F59E0B;color:#0B1120;border:2px solid #0B1120;font-weight:800;font-size:11px;box-shadow:0 4px 12px rgba(0,0,0,0.45);white-space:nowrap;">
          🚆 ${trainNumber}
        </div>
      </div>
    `,
  });
}

export function TrainRouteMap({ routeData }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const stationMarkersRef = useRef(new Map());
  const boundsRef = useRef(null);

  const {
    trainNumber,
    trainName,
    delayMinutes,
    currentLocation,
    currentCoords,
    averageSpeedKmph,
    nextStation,
    stations = [],
    dataLabel,
  } = routeData;

  useEffect(() => {
    if (!containerRef.current || stations.length === 0) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    });
    mapRef.current = map;

    addResilientTileLayer(map);

    const departedPoints = stations
      .filter((s) => s.status === 'DEPARTED')
      .map((s) => [s.lat, s.lng]);
    const upcomingPoints = stations
      .filter((s) => s.status !== 'DEPARTED')
      .map((s) => [s.lat, s.lng]);

    if (currentCoords) {
      const completedPath = [...departedPoints, [currentCoords.lat, currentCoords.lng]];
      if (completedPath.length >= 2) {
        L.polyline(completedPath, {
          color: '#F59E0B',
          weight: 5,
          opacity: 0.95,
        }).addTo(map);
      }

      const remainingPath = [[currentCoords.lat, currentCoords.lng], ...upcomingPoints];
      if (remainingPath.length >= 2) {
        L.polyline(remainingPath, {
          color: '#0284C7',
          weight: 4,
          opacity: 0.9,
          dashArray: '8 8',
        }).addTo(map);
      }
    } else {
      L.polyline(
        stations.map((s) => [s.lat, s.lng]),
        { color: '#F59E0B', weight: 4 }
      ).addTo(map);
    }

    const markerMap = new Map();
    const allCoords = [];

    stations.forEach((station) => {
      const isDeparted = station.status === 'DEPARTED';
      const isNext = nextStation?.code === station.code;
      const color = isNext ? '#F59E0B' : isDeparted ? '#10B981' : '#38BDF8';
      const radius = isNext ? 9 : 6.5;

      const marker = L.circleMarker([station.lat, station.lng], {
        radius,
        color: '#0B1120',
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      }).addTo(map);

      const timeLine = isDeparted
        ? `Departed: <strong>${station.actualOrExpectedDeparture}</strong>`
        : `Exp. Arrival: <strong>${station.actualOrExpectedArrival}</strong>`;

      marker.bindPopup(
        `
          <div style="min-width:170px;font-family:system-ui,sans-serif;">
            <div style="font-weight:700;font-size:13px;color:#F8FAFC;">${station.name} (${station.code})</div>
            <div style="margin-top:4px;font-size:12px;color:#CBD5E1;">${timeLine}</div>
            <div style="margin-top:2px;font-size:11px;color:#94A3B8;">Platform ${station.platform} · ${station.distanceKm} km</div>
          </div>
        `,
        { className: 'railsaathi-popup' }
      );

      markerMap.set(station.code, marker);
      allCoords.push([station.lat, station.lng]);
    });

    stationMarkersRef.current = markerMap;

    if (currentCoords) {
      const trainMarker = L.marker([currentCoords.lat, currentCoords.lng], {
        icon: createTrainIcon(trainNumber),
        zIndexOffset: 1000,
      }).addTo(map);

      trainMarker.bindPopup(
        `
          <div style="min-width:190px;font-family:system-ui,sans-serif;">
            <div style="font-weight:700;font-size:13px;color:#FBBF24;">${trainNumber} · ${trainName}</div>
            <div style="margin-top:4px;font-size:12px;color:#F1F5F9;">${currentLocation}</div>
            <div style="margin-top:4px;font-size:11px;color:#94A3B8;">
              ${delayMinutes > 0 ? `+${delayMinutes}m delay` : 'On Time'} · ${averageSpeedKmph} km/h
            </div>
          </div>
        `,
        { className: 'railsaathi-popup' }
      );

      allCoords.push([currentCoords.lat, currentCoords.lng]);
    }

    if (allCoords.length > 0) {
      const bounds = L.latLngBounds(allCoords);
      boundsRef.current = bounds;
      map.fitBounds(bounds, { padding: [36, 36] });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      stationMarkersRef.current.clear();
    };
  }, [
    trainNumber,
    trainName,
    delayMinutes,
    currentLocation,
    currentCoords,
    averageSpeedKmph,
    nextStation,
    stations,
  ]);

  function handleCenterOnTrain() {
    if (mapRef.current && currentCoords) {
      mapRef.current.setView([currentCoords.lat, currentCoords.lng], 8, {
        animate: true,
      });
    }
  }

  function handleFitRoute() {
    if (mapRef.current && boundsRef.current) {
      mapRef.current.fitBounds(boundsRef.current, { padding: [36, 36], animate: true });
    }
  }

  function handleFocusStation(station) {
    if (!mapRef.current) return;
    mapRef.current.setView([station.lat, station.lng], 9, { animate: true });
    const marker = stationMarkersRef.current.get(station.code);
    if (marker) {
      marker.openPopup();
    }
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 shadow-lg shadow-black/25">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-300 tabular-nums">
                {trainNumber}
              </span>
              <h2 className="text-base font-bold text-slate-50 sm:text-lg">
                {trainName}
              </h2>
            </div>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-sky-300">
              <Navigation className="h-3.5 w-3.5 shrink-0" />
              {currentLocation}
            </p>
          </div>
          <DemoBadge label={dataLabel || 'Demo data'} />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCenterOnTrain}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Center on Train
          </button>
          <button
            type="button"
            onClick={handleFitRoute}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Fit Full Route
          </button>
        </div>

        <div className="mt-3 overflow-hidden rounded-xl border border-slate-700">
          <div
            ref={containerRef}
            className="h-[360px] w-full sm:h-[440px] lg:h-[540px] bg-slate-900"
            aria-label={`Route map for train ${trainNumber}`}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Departed station
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Next stop ({nextStation?.code})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Upcoming station
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 lg:sticky lg:top-6">
        <h3 className="text-sm font-bold text-slate-100">
          Jump to Station on Map ({stations.length})
        </h3>
        <div className="mt-3 flex flex-wrap gap-2 lg:flex-col">
          {stations.map((station) => {
            const isNext = nextStation?.code === station.code;
            return (
              <button
                key={station.code}
                type="button"
                onClick={() => handleFocusStation(station)}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isNext
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : station.status === 'DEPARTED'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-sky-400/50'
                }`}
              >
                {station.code} · {station.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
