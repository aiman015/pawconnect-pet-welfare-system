import { useEffect, useState } from 'react';
import { getClinicPhoto } from '../../utils/clinicPhotos';
import { cn } from '../../utils/cn';

/**
 * A clinic's photo. While it loads a soft shimmer shows; if it cannot load
 * (no internet, photo removed) the `fallback` (the clinic's name badge) shows,
 * so a card never shows a broken or repeated image.
 */
const ClinicPhoto = ({ clinic, className = '', fallback = null, loading = 'lazy', width = 480, height = 0 }) => {
  const src = getClinicPhoto(clinic, { width, height });
  const [state, setState] = useState('loading'); // loading | ready | failed

  useEffect(() => setState('loading'), [src]);

  if (!src || state === 'failed') return fallback;

  return (
    <div className={cn('relative overflow-hidden bg-surface-2', className)}>
      {state === 'loading' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-surface-2 via-ivory to-surface-2"
        />
      )}
      <img
        src={src}
        alt={`${clinic?.name || 'Veterinary clinic'}`}
        loading={loading}
        fetchPriority={loading === 'eager' ? 'high' : 'auto'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setState('ready')}
        onError={() => setState('failed')}
        className={cn(
          'h-full w-full object-cover transition-opacity duration-300',
          state === 'ready' ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
};

export default ClinicPhoto;
