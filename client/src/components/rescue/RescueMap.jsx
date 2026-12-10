import { useEffect, useMemo } from 'react';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import ClusterLayer from '../common/ClusterLayer';
import { getPinColor, PIN_COLOR_MAP } from './rescueConstants';

const createRescuePin = (hex, symbol = '🐾') =>
  L.divIcon({
    className: 'pawconnect-rescue-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:${hex};color:#FBF8F2;border:3px solid #FFFFFF;box-shadow:0 5px 14px rgba(31,77,58,0.28);font-size:14px;">${symbol}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });

const PIN_ICONS = {
  red: createRescuePin(PIN_COLOR_MAP.red.hex, '!'),
  orange: createRescuePin(PIN_COLOR_MAP.orange.hex, '🐾'),
  blue: createRescuePin(PIN_COLOR_MAP.blue.hex, '?'),
  green: createRescuePin(PIN_COLOR_MAP.green.hex, '✓'),
};

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const MapCenterUpdater = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (Array.isArray(center) && center.length === 2) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center, zoom, map]);
  return null;
};

const ClickSelector = ({ selectable, onSelectLocation }) => {
  useMapEvents({
    click(e) {
      if (selectable && onSelectLocation) {
        onSelectLocation({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });
  return null;
};

const RescueMap = ({
  rescues = [],
  center = [33.6844, 73.0479],
  zoom = 11,
  heightClass = 'h-[460px]',
  selectable = false,
  selectedPin = null,
  onSelectLocation,
  showLegend = true,
}) => {
  const clusterItems = useMemo(() => {
    if (selectable) return [];
    return rescues
      .map((rescue) => {
        const coords = rescue.location?.coordinates;
        if (!Array.isArray(coords) || coords.length !== 2) return null;
        const [lng, lat] = coords;
        const colorKey = getPinColor(rescue);
        const icon = PIN_ICONS[colorKey] || PIN_ICONS.orange;
        const popupHtml = `
          <div style="min-width:190px;font-family:Nunito,sans-serif;">
            <p style="font-size:12px;font-weight:800;text-transform:capitalize;color:#22302A;margin:0 0 4px;">
              ${escapeHtml(rescue.animalType)} · ${escapeHtml(String(rescue.condition || '').replace(/-/g, ' '))}
            </p>
            <p style="font-size:11px;color:#667A6F;margin:0 0 4px;">
              ${escapeHtml(rescue.location?.address || rescue.location?.city || '')}
            </p>
            <p style="font-size:11px;font-weight:700;text-transform:capitalize;color:#1F4D3A;margin:0 0 8px;">
              Status: ${escapeHtml(String(rescue.status || '').replace(/-/g, ' '))}
            </p>
            <button
              type="button"
              data-route="/rescue/${escapeHtml(rescue._id)}"
              style="background:#1F4D3A;color:#FFFFFF;border:0;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;"
            >
              View Case
            </button>
          </div>
        `;
        return { id: rescue._id, position: [lat, lng], icon, popupHtml };
      })
      .filter(Boolean);
  }, [rescues, selectable]);

  return (
    <div className="space-y-3">
      <div
        className={`relative overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-soft ${heightClass}`}
      >
        <MapContainer
          center={center}
          zoom={zoom}
          scrollWheelZoom={false}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapCenterUpdater center={center} zoom={zoom} />
          <ClickSelector
            selectable={selectable}
            onSelectLocation={onSelectLocation}
          />

          {selectable && selectedPin && (
            <Marker
              position={[selectedPin.lat, selectedPin.lng]}
              icon={PIN_ICONS.orange}
            >
              <Popup>
                <span className="text-xs font-bold text-ink-900">
                  Selected Rescue Pin ({selectedPin.lat.toFixed(4)},{' '}
                  {selectedPin.lng.toFixed(4)})
                </span>
              </Popup>
            </Marker>
          )}

          {!selectable && <ClusterLayer items={clusterItems} />}
        </MapContainer>
      </div>

      {showLegend && !selectable && (
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-ink-700">
          {Object.entries(PIN_COLOR_MAP).map(([key, meta]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: meta.hex }}
              />
              {meta.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default RescueMap;
