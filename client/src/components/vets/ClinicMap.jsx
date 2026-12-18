import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  MapContainer,
  Marker,
  Popup,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import ClusterLayer from '../common/ClusterLayer';
import { COLORS } from '../../constants/theme';
import { useMapLanguage } from '../../hooks/useMapLanguage';
import MapTiles from '../common/MapTiles';
import {
  MAP_TEXT as TEXT,
  PAKISTAN_CENTER,
  PAKISTAN_ZOOM,
  buildClinicPopupHtml,
  toLatLng,
} from './mapShared';
import { cn } from '../../utils/cn';
import SafeBoundary from '../common/SafeBoundary';

// Whole of Pakistan, used when there are no clinics to fit the view to.
const PAKISTAN_BOUNDS = [
  [23.5, 60.8],
  [37.2, 77.9],
];



const createPinIcon = (color, label = '🐾') =>
  L.divIcon({
    className: 'pawconnect-leaflet-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:${color};color:#FBF8F2;border:3px solid #FFFFFF;box-shadow:0 6px 14px rgba(31,77,58,0.28);font-size:15px;">${label}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -34],
  });

const CLINIC_ICON = createPinIcon(COLORS.brand, '🐾');
const EMERGENCY_ICON = createPinIcon(COLORS.danger, '✚');
const USER_ICON = createPinIcon(COLORS.info, '📍');



/**
 * Moves the map when the data changes:
 *  - focusKey changes (new search, filter or city): fit all clinic pins,
 *    or show the whole of Pakistan when there are none
 *  - a fixed center/zoom is given (detail page, user location): go there
 */
const MapViewport = ({ points, center, zoom, fitToPoints, focusKey }) => {
  const map = useMap();
  const lastKey = useRef(null);

  useEffect(() => {
    if (!fitToPoints) {
      if (Array.isArray(center) && center.length === 2) {
        map.setView(center, zoom || map.getZoom(), { animate: true });
      }
      return;
    }
    if (lastKey.current === focusKey) return;
    lastKey.current = focusKey;

    if (points.length === 0) {
      map.fitBounds(PAKISTAN_BOUNDS, { padding: [12, 12] });
    } else if (points.length === 1) {
      map.setView(points[0], 13, { animate: true });
    } else {
      map.fitBounds(points, { padding: [36, 36], maxZoom: 13 });
    }
  }, [map, points, center, zoom, fitToPoints, focusKey]);

  return null;
};

const LeafletClinicMap = ({
  clinics = [],
  userLocation = null,
  center = PAKISTAN_CENTER,
  zoom = PAKISTAN_ZOOM,
  heightClass = 'h-[460px] lg:h-[640px]',
  fitToClinics = false,
  focusKey = '',
  showLanguageToggle = true,
  fitIncludesUser = true,
}) => {
  const [language, setLanguage] = useMapLanguage();
  const t = TEXT[language];

  const points = useMemo(
    () => clinics.map(toLatLng).filter(Boolean),
    [clinics]
  );
  // When your location is known, the view fits you and the clinics together.
  const fitPoints = useMemo(
    () =>
      userLocation && fitIncludesUser
        ? [...points, [userLocation.lat, userLocation.lng]]
        : points,
    [points, userLocation, fitIncludesUser]
  );

  const clusterItems = useMemo(() => {
    return clinics
      .map((clinic) => {
        const position = toLatLng(clinic);
        if (!position) return null;
        const popupHtml = buildClinicPopupHtml(clinic, t);
        return {
          id: clinic._id,
          position,
          icon: clinic.isEmergency ? EMERGENCY_ICON : CLINIC_ICON,
          popupHtml,
        };
      })
      .filter(Boolean);
  }, [clinics, t]);

  const userCenter = userLocation ? [userLocation.lat, userLocation.lng] : null;

  return (
    <div
      className={`relative isolate z-0 overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-soft ${heightClass}`}
    >
      <MapContainer
        center={userCenter || center}
        zoom={userCenter ? 12 : zoom}
        minZoom={4}
        maxZoom={19}
        scrollWheelZoom={false}
        zoomControl={false}
        className="z-0 h-full w-full"
      >
        <MapTiles language={language} />
        {/* Re-created when the language changes so the button tooltips update */}
        <ZoomControl
          key={`zoom-${language}`}
          position={language === 'ur' ? 'topright' : 'topleft'}
          zoomInTitle={t.zoomIn}
          zoomOutTitle={t.zoomOut}
        />
        <MapViewport
          points={fitPoints}
          center={userCenter || center}
          zoom={userCenter ? 12 : zoom}
          fitToPoints={fitToClinics}
          focusKey={`${focusKey}|${userCenter && fitIncludesUser ? userCenter.join(',') : ''}`}
        />

        {userLocation && (
          <Marker position={userCenter} icon={USER_ICON}>
            <Popup>
              <div dir={t.dir} className="font-sans text-xs font-bold text-ink-900">
                {t.you}
              </div>
            </Popup>
          </Marker>
        )}

        <ClusterLayer items={clusterItems} />
      </MapContainer>

      {/* Language switch + legend, kept above the map tiles */}
      <div
        className={cn(
          'pointer-events-none absolute bottom-7 z-[500] flex max-w-[calc(100%-1.5rem)] flex-col gap-1.5',
          language === 'ur' ? 'left-3 items-start' : 'right-3 items-end'
        )}
      >
        {showLanguageToggle && (
          <div
            role="radiogroup"
            aria-label={t.label}
            className="pointer-events-auto inline-flex overflow-hidden rounded-xl border border-ink-700/15 bg-white/95 p-0.5 text-xs font-bold shadow-soft-sm backdrop-blur"
          >
            {[
              { value: 'en', label: 'English' },
              { value: 'ur', label: 'اردو' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={language === option.value}
                lang={option.value}
                onClick={() => setLanguage(option.value)}
                className={cn(
                  'rounded-lg px-3 py-1.5 transition',
                  language === option.value
                    ? 'bg-brand-500 text-white'
                    : 'text-[#22302A] hover:bg-brand-50'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
        <div
          dir={t.dir}
          className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl bg-white/95 px-2.5 py-1.5 text-[10px] font-bold text-[#22302A] shadow-soft-sm"
        >
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS.brand }} />
            {t.legendClinic}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS.danger }} />
            {t.legendEmergency}
          </span>
        </div>
      </div>
    </div>
  );
};

export { PAKISTAN_CENTER, PAKISTAN_ZOOM };

// Google Maps is used when a key is set in client/.env:
//   VITE_GOOGLE_MAPS_API_KEY=your-key
// Without a key, or if Google refuses the key, the free map is shown.
const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const GoogleClinicMap = lazy(() => import('./GoogleClinicMap'));

const ClinicMap = (props) => {
  const [googleFailed, setGoogleFailed] = useState(false);
  if (!GOOGLE_MAPS_KEY || googleFailed) return <LeafletClinicMap {...props} />;
  return (
    <SafeBoundary
      name="Google map"
      fallback={<LeafletClinicMap {...props} />}
      onError={() => setGoogleFailed(true)}
    >
      <Suspense
        fallback={
          <div
            className={`animate-pulse rounded-2xl border border-line bg-surface-2 ${
              props.heightClass || 'h-[460px] lg:h-[640px]'
            }`}
          />
        }
      >
        <GoogleClinicMap
          {...props}
          apiKey={GOOGLE_MAPS_KEY}
          onFail={() => setGoogleFailed(true)}
        />
      </Suspense>
    </SafeBoundary>
  );
};

export default ClinicMap;
