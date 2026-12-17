import { useEffect, useMemo, useRef, useState } from 'react';
import { TileLayer, useMap } from 'react-leaflet';
import { useTheme } from '../../context/ThemeContext';

/**
 * Map tiles per language (all free, no API key or card needed).
 *  en: Esri's clean grey "canvas" map with English labels (light or dark to
 *      match the app), and Esri's street map when zoomed in close.
 *  ur: OpenStreetMap standard, which prints the local names used in
 *      Pakistan (Urdu script for cities, roads and areas)
 * If the English tiles cannot load, the map falls back to OpenStreetMap.
 */
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const ESRI_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors';
const CANVAS_MAX_ZOOM = 16; // Esri's canvas maps stop at zoom 16

const englishLayers = (dark) => {
  const shade = dark ? 'Dark' : 'Light';
  return [
    {
      id: `canvas-${shade}`,
      url: `${ESRI}/Canvas/World_${shade}_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
      attribution: ESRI_ATTRIBUTION,
      maxZoom: CANVAS_MAX_ZOOM,
      maxNativeZoom: CANVAS_MAX_ZOOM,
    },
    {
      id: `labels-${shade}`,
      url: `${ESRI}/Canvas/World_${shade}_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
      attribution: '',
      maxZoom: CANVAS_MAX_ZOOM,
      maxNativeZoom: CANVAS_MAX_ZOOM,
    },
    {
      id: 'streets',
      url: `${ESRI}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`,
      attribution: ESRI_ATTRIBUTION,
      minZoom: CANVAS_MAX_ZOOM + 1,
      maxZoom: 19,
      maxNativeZoom: 18,
    },
  ];
};

const URDU_LAYER = {
  id: 'osm-ur',
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> کے معاونین',
  subdomains: 'abc',
  maxZoom: 19,
  maxNativeZoom: 19,
};
const FALLBACK_TILES = {
  ...URDU_LAYER,
  id: 'osm-fallback',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

/**
 * The map background used by every map in PawConnect (clinics, emergency,
 * rescue cases, lost & found). Fast free tiles from Esri's CDN that match
 * light and dark mode, with English labels; 'ur' shows OpenStreetMap's
 * Urdu names. If the English tiles keep failing, it switches to
 * OpenStreetMap so a map is never blank.
 */
const MapTiles = ({ language = 'en' }) => {
  const map = useMap();
  const { theme } = useTheme();
  const [englishFailed, setEnglishFailed] = useState(false);
  const tileErrors = useRef(0);
  const tileLoaded = useRef(false);

  const useFallback = language === 'en' && englishFailed;
  const darkTiles = language === 'en' && !useFallback && theme === 'dark';
  const layers = useFallback
    ? [FALLBACK_TILES]
    : language === 'ur'
      ? [URDU_LAYER]
      : englishLayers(theme === 'dark');

  // Tiles that are already dark skip the extra dark-mode dimming (see index.css).
  useEffect(() => {
    const el = map.getContainer().parentElement;
    if (!el) return undefined;
    el.classList.toggle('map-dark-tiles', darkTiles);
    return () => el.classList.remove('map-dark-tiles');
  }, [map, darkTiles]);

  const handlers = useMemo(
    () => ({
      tileload: () => {
        tileLoaded.current = true;
      },
      tileerror: () => {
        if (language !== 'en' || tileLoaded.current) return;
        tileErrors.current += 1;
        if (tileErrors.current >= 4) setEnglishFailed(true);
      },
    }),
    [language]
  );

  return layers.map((layer) => (
    <TileLayer
      key={layer.id}
      attribution={layer.attribution}
      url={layer.url}
      subdomains={layer.subdomains || 'abc'}
      minZoom={layer.minZoom}
      maxZoom={layer.maxZoom}
      maxNativeZoom={layer.maxNativeZoom}
      className="pc-tile-layer"
      // Keep nearby tiles ready so panning feels instant
      keepBuffer={4}
      updateWhenZooming={false}
      eventHandlers={handlers}
    />
  ));
};

export default MapTiles;
