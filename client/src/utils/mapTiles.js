import L from 'leaflet';

const PRIMARY_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const FALLBACK_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';

/**
 * Adds ArcGIS / Esri World Street Map tiles (reliable public CDN tiles with full India city/rail-corridor detail
 * and no Referer 403 or watermark block on localhost/embedded browsers), with failover to Esri Topo Map.
 */
export function addResilientTileLayer(map) {
  const primary = L.tileLayer(PRIMARY_TILES, {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, OpenStreetMap contributors',
    maxZoom: 18,
  }).addTo(map);

  let switched = false;
  primary.on('tileerror', () => {
    if (switched) return;
    switched = true;
    map.removeLayer(primary);
    L.tileLayer(FALLBACK_TILES, {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 18,
    }).addTo(map);
  });

  return primary;
}
