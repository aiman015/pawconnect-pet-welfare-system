import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { GOOGLE_MAPS_KEY } from '../vets/mapShared';
import { useMapLanguage } from '../../hooks/useMapLanguage';
import SafeBoundary from './SafeBoundary';

/**
 * Loads Google Maps quietly in the background once the first page is on screen,
 * so every map in the site (Find Vets, Emergency, Rescue, Lost & Found, admin)
 * opens straight away instead of waiting for Google's script.
 * It draws no map, so it does not count as a map view.
 */
const MapsWarmup = () => {
  const [ready, setReady] = useState(false);
  const [language] = useMapLanguage();

  useEffect(() => {
    if (!GOOGLE_MAPS_KEY) return undefined;
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 2000));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => {
      setReady(true);
      // The app's own map code, so it is ready too.
      import('../rescue/GoogleRescueMap').catch(() => {});
      import('../vets/GoogleClinicMap').catch(() => {});
    });
    return () => cancel(id);
  }, []);

  if (!ready || !GOOGLE_MAPS_KEY) return null;
  // Same key, language and region as the real maps, so they reuse this load.
  return (
    <SafeBoundary name="map warm-up">
      <APIProvider apiKey={GOOGLE_MAPS_KEY} language={language === 'ur' ? 'ur' : 'en'} region="PK">
        {null}
      </APIProvider>
    </SafeBoundary>
  );
};

export default MapsWarmup;
