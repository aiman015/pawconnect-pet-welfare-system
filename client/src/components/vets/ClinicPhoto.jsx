import { useEffect, useState } from 'react';
import { getClinicPhoto } from '../../utils/clinicPhotos';
import { IMAGES } from '../../constants/images';
import { cn } from '../../utils/cn';

// Vet photos that ship with the app. One of them shows instantly, so a card is
// never a grey box while the clinic's own photo downloads from the internet.
const LOCAL_VET_PHOTOS = [IMAGES.HOSPITAL, IMAGES.VET_CHECKUP, IMAGES.VET_HOSPITAL_ALT, IMAGES.VET_PUPPY];
const pickLocal = (clinic) => {
  const key = String(clinic?._id || clinic?.name || '');
  const n = [...key].reduce((sum, ch) => (sum + ch.charCodeAt(0)) % 997, 0);
  return LOCAL_VET_PHOTOS[n % LOCAL_VET_PHOTOS.length];
};

/**
 * A clinic's photo. A bundled vet photo shows straight away; the clinic's real
 * photo fades in on top once it arrives. If the real photo cannot load (slow or
 * no internet), the bundled photo simply stays, so there is never a broken image.
 */
const ClinicPhoto = ({ clinic, className = '', loading = 'lazy', width = 480, height = 0 }) => {
  const src = getClinicPhoto(clinic, { width, height });
  const local = pickLocal(clinic);
  const [state, setState] = useState('loading'); // loading | ready | failed

  useEffect(() => setState('loading'), [src]);

  return (
    <div className={cn('relative overflow-hidden bg-surface-2', className)}>
      <img
        src={local}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {src && state !== 'failed' && (
        <img
          src={src}
          alt={`${clinic?.name || 'Veterinary clinic'}`}
          loading={loading}
          fetchPriority={loading === 'eager' ? 'high' : 'low'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setState('ready')}
          onError={() => setState('failed')}
          className={cn(
            'relative h-full w-full object-cover transition-opacity duration-500',
            state === 'ready' ? 'opacity-100' : 'opacity-0'
          )}
        />
      )}
    </div>
  );
};

export default ClinicPhoto;
