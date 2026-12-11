import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  APIProvider,
  ColorScheme,
  Map,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import { COLORS } from '../../constants/theme';
import { useMapLanguage } from '../../hooks/useMapLanguage';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';
import {
  MAP_TEXT,
  PAKISTAN_CENTER,
  PAKISTAN_ZOOM,
  buildClinicPopupHtml,
  toLatLng,
} from './mapShared';

/**
 * The real Google Map, used when VITE_GOOGLE_MAPS_API_KEY is set.
 * Labels come from Google in English or Urdu. Pins, pop-ups and the
 * language switch work the same as on the free map.
 */

// A Map ID is needed for Google's current marker type. DEMO_MAP_ID is
// Google's own test ID; set VITE_GOOGLE_MAP_ID to your own for production.
const MAP_ID = (import.meta.env.VITE_GOOGLE_MAP_ID || '').trim() || 'DEMO_MAP_ID';

const PAKISTAN_BOUNDS = { south: 23.5, west: 60.8, north: 37.1, east: 77.9 };

const makePin = (color, label) => {
  const el = document.createElement('div');
  el.style.cssText = `display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:${color};color:#FBF8F2;border:3px solid #FFFFFF;box-shadow:0 6px 14px rgba(31,77,58,0.28);font-size:15px;cursor:pointer;`;
  el.textContent = label;
  return el;
};

// Pins, clusters and the pop-up, drawn straight onto the Google map.
const ClinicMarkers = ({ clinics, t }) => {
  const map = useMap();
  const markerLib = useMapsLibrary('marker');
  const clustererRef = useRef(null);
  const infoRef = useRef(null);

  useEffect(() => {
    if (!map || !markerLib) return undefined;
    if (!infoRef.current) infoRef.current = new window.google.maps.InfoWindow();
    if (!clustererRef.current) clustererRef.current = new MarkerClusterer({ map });

    const markers = clinics
      .map((clinic) => {
        const position = toLatLng(clinic);
        if (!position) return null;
        const marker = new markerLib.AdvancedMarkerElement({
          position: { lat: position[0], lng: position[1] },
          title: clinic.name,
          content: makePin(
            clinic.isEmergency ? COLORS.danger : COLORS.brand,
            clinic.isEmergency ? '✚' : '🐾'
          ),
        });
        marker.addListener('click', () => {
          infoRef.current.setContent(buildClinicPopupHtml(clinic, t));
          infoRef.current.open({ map, anchor: marker });
        });
        return marker;
      })
      .filter(Boolean);

    clustererRef.current.clearMarkers();
    clustererRef.current.addMarkers(markers);
    return () => {
      clustererRef.current?.clearMarkers();
      markers.forEach((m) => {
        m.map = null;
      });
    };
  }, [map, markerLib, clinics, t]);

  useEffect(
    () => () => {
      clustererRef.current?.setMap(null);
      infoRef.current?.close();
    },
    []
  );

  return null;
};

// "You are here" pin.
const UserMarker = ({ userLocation }) => {
  const map = useMap();
  const markerLib = useMapsLibrary('marker');
  useEffect(() => {
    if (!map || !markerLib || !userLocation) return undefined;
    const marker = new markerLib.AdvancedMarkerElement({
      map,
      position: { lat: userLocation.lat, lng: userLocation.lng },
      content: makePin(COLORS.info, '📍'),
      zIndex: 999,
    });
    return () => {
      marker.map = null;
    };
  }, [map, markerLib, userLocation]);
  return null;
};

// Moves the view when the results change (same rules as the free map).
const Viewport = ({ clinics, center, zoom, fitToClinics, focusKey, userLocation, fitIncludesUser }) => {
  const map = useMap();
  const lastKey = useRef(null);

  useEffect(() => {
    if (!map) return;
    if (userLocation && !fitToClinics) {
      map.setCenter({ lat: userLocation.lat, lng: userLocation.lng });
      map.setZoom(12);
      return;
    }
    if (!fitToClinics) {
      if (Array.isArray(center) && center.length === 2) {
        map.setCenter({ lat: center[0], lng: center[1] });
        if (zoom) map.setZoom(zoom);
      }
      return;
    }
    const withUser = Boolean(userLocation && fitIncludesUser);
    const key = `${focusKey}|${withUser ? `${userLocation.lat},${userLocation.lng}` : ''}`;
    if (lastKey.current === key) return;
    lastKey.current = key;

    // When your location is known, the view fits you and the clinics together.
    const points = clinics.map(toLatLng).filter(Boolean);
    if (withUser) points.push([userLocation.lat, userLocation.lng]);
    if (points.length === 0) {
      map.fitBounds(PAKISTAN_BOUNDS, 12);
    } else if (points.length === 1) {
      map.setCenter({ lat: points[0][0], lng: points[0][1] });
      map.setZoom(13);
    } else {
      const bounds = new window.google.maps.LatLngBounds();
      points.forEach(([lat, lng]) => bounds.extend({ lat, lng }));
      map.fitBounds(bounds, 40);
    }
  }, [map, clinics, center, zoom, fitToClinics, focusKey, userLocation, fitIncludesUser]);

  return null;
};

const GoogleClinicMap = ({
  apiKey,
  onFail,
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
  const navigate = useNavigate();
  const [language, setLanguage] = useMapLanguage();
  const { theme } = useTheme();
  const t = MAP_TEXT[language];
  // Google loads its labels once per page, in the language chosen at load.
  const loadedLanguage = useRef(language);

  // Google calls this when the key is wrong or not allowed for this site.
  useEffect(() => {
    const previous = window.gm_authFailure;
    window.gm_authFailure = () => onFail?.();
    return () => {
      window.gm_authFailure = previous;
    };
  }, [onFail]);

  const switchLanguage = (next) => {
    setLanguage(next);
    // Reload once so Google draws the map in the new language.
    if (next !== loadedLanguage.current) window.location.reload();
  };

  // "View Clinic" buttons inside pop-ups open the clinic page in the app.
  const handleClick = (event) => {
    const button = event.target.closest?.('[data-route]');
    if (!button) return;
    event.preventDefault();
    navigate(button.getAttribute('data-route'));
  };

  const initialCenter = useMemo(
    () => ({ lat: center?.[0] ?? PAKISTAN_CENTER[0], lng: center?.[1] ?? PAKISTAN_CENTER[1] }),
    // only the first value is used; later moves go through Viewport
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div
      onClick={handleClick}
      className={`relative isolate z-0 overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-soft ${heightClass}`}
    >
      <APIProvider
        apiKey={apiKey}
        language={loadedLanguage.current === 'ur' ? 'ur' : 'en'}
        region="PK"
        onError={() => onFail?.()}
      >
        <Map
          mapId={MAP_ID}
          defaultCenter={initialCenter}
          defaultZoom={zoom || PAKISTAN_ZOOM}
          gestureHandling="cooperative"
          clickableIcons={false}
          streetViewControl={false}
          mapTypeControl
          fullscreenControl
          colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
          className="h-full w-full"
        >
          <Viewport
            clinics={clinics}
            center={center}
            zoom={zoom}
            fitToClinics={fitToClinics}
            focusKey={focusKey}
            userLocation={userLocation}
            fitIncludesUser={fitIncludesUser}
          />
          <ClinicMarkers clinics={clinics} t={t} />
          <UserMarker userLocation={userLocation} />
        </Map>
      </APIProvider>

      {/* Language switch + legend */}
      <div
        className={cn(
          'pointer-events-none absolute bottom-8 z-10 flex max-w-[calc(100%-1.5rem)] flex-col gap-1.5',
          language === 'ur' ? 'left-3 items-start' : 'right-14 items-end'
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
                onClick={() => switchLanguage(option.value)}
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

export default GoogleClinicMap;
