import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Maximize2, TrainFront } from 'lucide-react';
import { DemoBadge } from '../ui/DemoBadge';
import { addResilientTileLayer } from '../../utils/mapTiles';

function createMetroPin(label, color) {
  return L.divIcon({
    className: 'railsaathi-train-pin',
    iconSize: [50, 38],
    iconAnchor: [25, 19],
    popupAnchor: [0, -16],
    html: `
      <div style="display:flex;align-items:center;justify-content:center;padding:3px 8px;border-radius:9999px;background:${color};color:#0B1120;border:2px solid #0B1120;font-weight:800;font-size:11px;box-shadow:0 4px 14px rgba(0,0,0,0.45);white-space:nowrap;">
        🚇 ${label}
      </div>
    `,
  });
}

export function MetroLineMap({
  city,
  line,
  fromCode,
  toCode,
  userCoords,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const boundsRef = useRef(null);

  const stations = line?.stations || [];

  useEffect(() => {
    if (!containerRef.current || stations.length === 0) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    });
    mapRef.current = map;

    addResilientTileLayer(map);

    const points = stations.map((s) => [s.lat, s.lng]);
    L.polyline(points, {
      color: line.color || '#38BDF8',
      weight: 5,
      opacity: 0.92,
    }).addTo(map);

    stations.forEach((st, idx) => {
      const isFrom = st.code === fromCode;
      const isTo = st.code === toCode;
      const markerColor = isFrom ? '#10B981' : isTo ? '#F472B6' : line.color || '#38BDF8';
      const marker = L.circleMarker([st.lat, st.lng], {
        radius: isFrom || isTo ? 9 : 6,
        color: '#0B1120',
        weight: 2,
        fillColor: markerColor,
        fillOpacity: 1,
      }).addTo(map);

      marker.bindPopup(
        `<div class="text-xs leading-snug">
          <div style="font-weight:800;color:${markerColor};">Stop ${idx + 1} · ${st.name}</div>
          <div>${st.code}${isFrom ? ' · Boarding' : isTo ? ' · Drop-off' : ''}</div>
        </div>`,
        { className: 'railsaathi-popup' }
      );
    });

    const activeIdx = Math.min(
      stations.length - 1,
      Math.max(0, Number(line.activeTrainIndex) || 1)
    );
    const activeStation = stations[activeIdx];
    if (activeStation) {
      L.marker([activeStation.lat, activeStation.lng], {
        icon: createMetroPin('Live Metro', line.color || '#FACC15'),
      })
        .addTo(map)
        .bindPopup(
          `<div class="text-xs"><strong style="color:#FACC15;">${city} Live Metro</strong><br/>${line.nextTrainText}</div>`,
          { className: 'railsaathi-popup' }
        );
    }

    if (userCoords?.lat && userCoords?.lng) {
      L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: '#F59E0B',
        fillOpacity: 1,
      })
        .addTo(map)
        .bindPopup('<div class="text-xs font-bold">Your GPS Location</div>', {
          className: 'railsaathi-popup',
        });
    }

    const bounds = L.latLngBounds(points);
    boundsRef.current = bounds;
    map.fitBounds(bounds, { padding: [26, 26], maxZoom: 13 });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [city, line, fromCode, toCode, userCoords, stations]);

  return (
    <div className="glass-colorful overflow-hidden rounded-2xl border border-cyan-400/35 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-400/25 px-4 py-3">
        <div className="flex items-center gap-2">
          <TrainFront className="h-4 w-4 text-cyan-300" />
          <span className="text-xs font-extrabold text-slate-100 sm:text-sm">
            {city} · {line?.name}
          </span>
          <DemoBadge label="Live Metro Pin" />
        </div>
        <button
          type="button"
          onClick={() => {
            if (mapRef.current && boundsRef.current) {
              mapRef.current.fitBounds(boundsRef.current, { padding: [26, 26], maxZoom: 13 });
            }
          }}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Fit Line
        </button>
      </div>

      <div
        ref={containerRef}
        className="h-[260px] w-full sm:h-[320px]"
        aria-label="Interactive Metro station route map"
      />
    </div>
  );
}
