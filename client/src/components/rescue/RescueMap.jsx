
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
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
import { GOOGLE_MAPS_KEY } from '../vets/mapShared';
import { getPinColor, PIN_COLOR_MAP } from './rescueConstants';

const GoogleRescueMap = lazy(() => import('./GoogleRescueMap'));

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

const getRescuePosition = (rescue) => {
  const coords = rescue?.location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return null;

  const [lng, lat] = coords.map(Number);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  return [lat, lng];
};

const MapViewport = ({ rescues, center, zoom, fitToRescues }) => {
  const map = useMap();

  useEffect(() => {
    if (fitToRescues) {
      const points = rescues.map(getRescuePosition).filter(Boolean);

      if (points.length > 1) {
        map.fitBounds(points, {
          padding: [36, 36],
          maxZoom: 13,
        });
      } else if (points.length === 1) {
        map.setView(points[0], 13, { animate: true });
      } else if (Array.isArray(center) && center.length === 2) {
        map.setView(center, zoom || map.getZoom(), { animate: true });
      }

      return;
    }

    if (Array.isArray(center) && center.length === 2) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [map, rescues, center, zoom, fitToRescues]);

  return null;
};

const ClickSelector = ({ selectable, onSelectLocation }) => {
  useMapEvents({
    click(e) {
      if (selectable && onSelectLocation) {
        onSelectLocation({
          lat: e.latlng.lat,
          lng: e.latlng.lng,
        });
      }
    },
  });

  return null;
};

const LeafletRescueMap = ({
  rescues = [],
  center = [33.6844, 73.0479],
  zoom = 11,
  heightClass = 'h-[460px]',
  selectable = false,
  selectedPin = null,
  onSelectLocation,
  fitToRescues = false,
}) => {
  const clusterItems = useMemo(() => {
    if (selectable) return [];

    return rescues
      .map((rescue) => {
        const position = getRescuePosition(rescue);
        if (!position) return null;

        const colorKey = getPinColor(rescue);
        const icon = PIN_ICONS[colorKey] || PIN_ICONS.orange;

        const popupHtml = `
          <div style="min-width:190px;font-family:Nunito,sans-serif;">
            <p style="font-size:12px;font-weight:800;text-transform:capitalize;color:#22302A;margin:0 0 4px;">
              ${escapeHtml(rescue.animalType)} · ${escapeHtml(
                String(rescue.condition || '').replace(/-/g, ' ')
              )}
            </p>
            <p style="font-size:11px;color:#667A6F;margin:0 0 4px;">
              ${escapeHtml(
                rescue.location?.address || rescue.location?.city || ''
              )}
            </p>
            <p style="font-size:11px;font-weight:700;text-transform:capitalize;color:#1F4D3A;margin:0 0 8px;">
              Status: ${escapeHtml(
                String(rescue.status || '').replace(/-/g, ' ')
              )}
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

        return {
          id: rescue._id,
          position,
          icon,
          popupHtml,
        };
      })
      .filter(Boolean);
  }, [rescues, selectable]);

  return (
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

        <MapViewport
          rescues={rescues}
          center={center}
          zoom={zoom}
          fitToRescues={fitToRescues && !selectable}
        />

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
  );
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
  fitToRescues = false,
}) => {
  const [googleFailed, setGoogleFailed] = useState(false);

  const mapProps = {
    rescues,
    center,
    zoom,
    selectable,
    selectedPin,
    onSelectLocation,
    fitToRescues,
  };

  return (
    <div className="space-y-3">
      {GOOGLE_MAPS_KEY && !googleFailed ? (
        <div
          className={`relative overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-soft ${heightClass}`}
        >
          <Suspense
            fallback={
              <div className="h-full w-full animate-pulse bg-surface-2" />
            }
          >
            <GoogleRescueMap
              {...mapProps}
              onFail={() => setGoogleFailed(true)}
            />
          </Suspense>
        </div>
      ) : (
        <LeafletRescueMap
          {...mapProps}
          heightClass={heightClass}
        />
      )}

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
