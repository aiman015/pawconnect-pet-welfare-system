import { useCallback } from 'react';

/**
 * Returns a mousemove handler that writes --mx / --my (px) on the element so the
 * `.spotlight` CSS utility can paint a cursor-following glow + border.
 */
export function useSpotlight() {
  return useCallback((event) => {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }, []);
}

export default useSpotlight;
