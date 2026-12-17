import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'pawconnect-map-language';
const EVENT_NAME = 'pawconnect:map-language';

const readStored = () => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'ur' ? 'ur' : 'en';
  } catch {
    return 'en';
  }
};

/**
 * Map label language ('en' or 'ur'), remembered in this browser and shared
 * by every map on the page, so switching on one map switches them all.
 */
export const useMapLanguage = () => {
  const [language, setLanguageState] = useState(readStored);

  useEffect(() => {
    const sync = () => setLanguageState(readStored());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setLanguage = useCallback((next) => {
    const value = next === 'ur' ? 'ur' : 'en';
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // storage can be blocked; the choice still applies to this page
    }
    setLanguageState(value);
    window.dispatchEvent(new Event(EVENT_NAME));
  }, []);

  return [language, setLanguage];
};

export default useMapLanguage;
