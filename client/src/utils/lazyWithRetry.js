import { lazy } from 'react';

const RELOAD_FLAG = 'pawconnect_chunk_reload';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Like React.lazy, but survives a bad network moment or a new deployment.
 * If a page's code fails to download it tries once more, and if that also
 * fails it reloads the page one time to fetch the newest files.
 */
const lazyWithRetry = (importer) =>
  lazy(async () => {
    try {
      const mod = await importer();
      sessionStorage.removeItem(RELOAD_FLAG);
      return mod;
    } catch {
      await wait(800);
      try {
        return await importer();
      } catch (secondError) {
        if (!sessionStorage.getItem(RELOAD_FLAG)) {
          sessionStorage.setItem(RELOAD_FLAG, '1');
          window.location.reload();
          return new Promise(() => {}); // wait for the reload
        }
        throw secondError;
      }
    }
  });

export default lazyWithRetry;
