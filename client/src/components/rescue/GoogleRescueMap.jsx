import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  APIProvider,
  ColorScheme,
  Map,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import { useTheme } from '../../context/ThemeContext';
import { useMapLanguage } from '../../hooks/useMapLanguage';
import { GOOGLE_MAPS_KEY, GOOGLE_MAP_ID } from '../vets/mapShared';
import { getPinColor, PIN_COLOR_MAP } from './rescueConstants';
import { PIN_SYMBOLS, buildRescuePopupHtml } from './rescueMapShared';

/**
 * Rescue cases on the real Google map (used when VITE_GOOGLE_MAPS_API_KEY
 * is set). Same pins, clusters and pop-ups as the free map, plus
 * click-to-place a pin when reporting a rescue.
 */

const makePin = (color, label) => {
  const el = document.createElement('div');
  el.style.cssText = `display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:${color};color:#FBF8F2;border:3px solid #FFFFFF;box-shadow:0 5px 14px rgba(31,77,58,0.28);font-size:14px;cursor:pointer;`;
  el.textContent = label;
  return el;
};

const toLatLng = (rescue) => {
  const coords = rescue?.location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords.map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
};

const RescueMarkers = ({ rescues }) => {
  const map = useMap();
  const markerLib = useMapsLibrary('marker');
  const clustererRef = useRef(null);
  const infoRef = useRef(null);

  useEffect(() => {
    if (!map || !markerLib) return undefined;
    if (!infoRef.current) infoRef.current = new window.google.maps.InfoWindow();
    if (!clustererRef.current) clustererRef.current = new MarkerClusterer({ map });

    const markers = rescues
      .map((rescue) => {
        const position = toLatLng(rescue);
        if (!position) return null;
        const key = getPinColor(rescue);
        const marker = new markerLib.AdvancedMarkerElement({
          position,
          title: rescue.animalType || 'Rescue case',
          content: makePin(
            (PIN_COLOR_MAP[key] || PIN_COLOR_MAP.orange).hex,
            PIN_SYMBOLS[key] || PIN_SYMBOLS.orange
          ),
        });
        marker.addListener('click', () => {
          infoRef.current.setContent(buildRescuePopupHtml(rescue));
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
  }, [map, markerLib, rescues]);

  useEffect(
    () => () => {
      clustererRef.current?.setMap(null);
      infoRef.current?.close();
    },
    []
  );
  return null;
};

// Report page: click the map to place the rescue pin.
const PinPicker = ({ selectedPin, onSelectLocation }) => {
  const map = useMap();
  const markerLib = useMapsLibrary('marker');

  useEffect(() => {
    if (!map || !onSelectLocation) return undefined;
    const listener = map.addListener('click', (e) => {
      if (!e.latLng) return;
      onSelectLocation({ lat: e.latLng.lat(), lng: e.latLng.lng() });
    });
    return () => listener.remove();
  }, [map, onSelectLocation]);

  useEffect(() => {
    if (!map || !markerLib || !selectedPin) return undefined;
    const marker = new markerLib.AdvancedMarkerElement({
      map,
      position: { lat: selectedPin.lat, lng: selectedPin.lng },
      title: 'Selected rescue pin',
      content: makePin(PIN_COLOR_MAP.orange.hex, PIN_SYMBOLS.orange),
    });
    return () => {
      marker.map = null;
    };
  }, [map, markerLib, selectedPin]);

  return null;
};

// Moves the view: fits all cases, or goes to the given centre.
const Viewport = ({ rescues, center, zoom, fitToRescues }) => {
  const map = useMap();
  const lastKey = useRef(null);

  useEffect(() => {
    if (!map) return;
    const points = fitToRescues ? rescues.map(toLatLng).filter(Boolean) : [];
    const key = fitToRescues
      ? points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|')
      : `${center?.[0]},${center?.[1]},${zoom}`;
    if (lastKey.current === key) return;
    lastKey.current = key;

    if (fitToRescues && points.length > 1) {
      const bounds = new window.google.maps.LatLngBounds();
      points.forEach((p) => bounds.extend(p));
      map.fitBounds(bounds, 48);
    } else if (fitToRescues && points.length === 1) {
      map.setCenter(points[0]);
      map.setZoom(13);
    } else if (Array.isArray(center) && center.length === 2) {
      map.setCenter({ lat: Number(center[0]), lng: Number(center[1]) });
      if (zoom) map.setZoom(zoom);
    }
  }, [map, rescues, center, zoom, fitToRescues]);

  return null;
};

const GoogleRescueMap = ({
  rescues = [],
  center = [33.6844, 73.0479],
  zoom = 11,
  selectable = false,
  selectedPin = null,
  onSelectLocation,
  fitToRescues = false,
  onFail,
}) => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [language] = useMapLanguage();
  const loadedLanguage = useRef(language);

  // Google calls this when the key is wrong or not allowed for this site.
  useEffect(() => {
    const previous = window.gm_authFailure;
    window.gm_authFailure = () => onFail?.();
    return () => {
      window.gm_authFailure = previous;
    };
  }, [onFail]);

  // "View Case" buttons inside pop-ups open the case in the app.
  const handleClick = (event) => {
    const button = event.target.closest?.('[data-route]');
    if (!button) return;
    event.preventDefault();
    navigate(button.getAttribute('data-route'));
  };

  return (
    <div className="h-full w-full" onClick={handleClick}>
      <APIProvider
        apiKey={GOOGLE_MAPS_KEY}
        language={loadedLanguage.current === 'ur' ? 'ur' : 'en'}
        region="PK"
        onError={() => onFail?.()}
      >
        <Map
          mapId={GOOGLE_MAP_ID}
          defaultCenter={{ lat: Number(center?.[0]) || 33.6844, lng: Number(center?.[1]) || 73.0479 }}
          defaultZoom={zoom || 11}
          gestureHandling="cooperative"
          clickableIcons={false}
          streetViewControl={false}
          mapTypeControl
          fullscreenControl
          draggableCursor={selectable ? 'crosshair' : undefined}
          colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
          className="h-full w-full"
        >
          <Viewport
            rescues={rescues}
            center={center}
            zoom={zoom}
            fitToRescues={fitToRescues && !selectable}
          />
          {selectable ? (
            <PinPicker selectedPin={selectedPin} onSelectLocation={onSelectLocation} />
          ) : (
            <RescueMarkers rescues={rescues} />
          )}
        </Map>
      </APIProvider>
    </div>
  );
};

export default GoogleRescueMap;
