import { useEffect, useRef, useState } from 'react';
import { IMAGES } from '../../constants/images';
import { cn } from '../../utils/cn';

const INLINE_FALLBACK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%231F6F5C'/%3E%3Cstop offset='1' stop-color='%230E2F27'/%3E%3C/linearGradient%3E%3CradialGradient id='r' cx='0.8' cy='0.1' r='0.8'%3E%3Cstop offset='0' stop-color='%23E3B866' stop-opacity='0.45'/%3E%3Cstop offset='1' stop-color='%23E3B866' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='400' height='300' fill='url(%23g)'/%3E%3Crect width='400' height='300' fill='url(%23r)'/%3E%3Cg fill='white' fill-opacity='0.9'%3E%3Ccircle cx='168' cy='120' r='15'/%3E%3Ccircle cx='200' cy='102' r='15'/%3E%3Ccircle cx='232' cy='120' r='15'/%3E%3Cpath d='M200 134c-24 0-41 19-41 37 0 13 11 20 24 20 8 0 12-2 17-2s9 2 17 2c13 0 24-7 24-20 0-18-17-37-41-37z'/%3E%3C/g%3E%3C/svg%3E";

const SafeImage = ({
  src,
  alt = 'PawConnect companion',
  fallbackSrc = IMAGES.PLACEHOLDER,
  className = '',
  wrapperClassName = '',
  loading = 'lazy',
  decoding = 'async',
  ...rest
}) => {
  const imgRef = useRef(null);
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);
  const [loaded, setLoaded] = useState(false);

  // Follow changes to the src prop
  useEffect(() => {
    setImgSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  // A cached image can finish loading before onLoad is attached,
  // so check the element directly whenever the source changes.
  useEffect(() => {
    const el = imgRef.current;
    setLoaded(Boolean(el && el.complete && el.naturalWidth > 0));
  }, [imgSrc]);

  const handleError = () => {
    if (imgSrc !== fallbackSrc && fallbackSrc) {
      setImgSrc(fallbackSrc);
    } else if (imgSrc !== INLINE_FALLBACK_SVG) {
      setImgSrc(INLINE_FALLBACK_SVG);
    }
    setLoaded(true);
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-surface-2',
        wrapperClassName
      )}
    >
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-surface-2 via-ivory to-surface-2"
        />
      )}
      <img
        ref={imgRef}
        src={imgSrc}
        alt={alt}
        loading={loading}
        decoding={decoding}
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={cn(
          'transition-opacity duration-300',
          loaded ? 'opacity-100' : 'opacity-0',
          className
        )}
        {...rest}
      />
    </div>
  );
};

export default SafeImage;