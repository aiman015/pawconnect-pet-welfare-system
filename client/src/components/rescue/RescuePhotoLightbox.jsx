import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import SafeImage from '../common/SafeImage';
import { resolveMediaUrl } from '../../utils/media';

const RescuePhotoLightbox = ({ photos = [], isOpen, initialIndex = 0, onClose }) => {
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    setIndex(initialIndex);
  }, [initialIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setIndex((i) => (i + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setIndex((i) => (i - 1 + photos.length) % photos.length);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, photos.length, onClose]);

  if (!photos || photos.length === 0) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink-900/85 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            className="relative z-10 max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-ivory p-3 shadow-soft-lg"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo lightbox"
              className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-ink-900/80 bg-ivory hover:text-ink-900"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex items-center justify-center overflow-hidden rounded-2xl bg-ink-900/5">
              <SafeImage
                src={resolveMediaUrl(photos[index])}
                alt={`Rescue photo ${index + 1}`}
                className="max-h-[75vh] w-full object-contain"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setIndex((i) => (i - 1 + photos.length) % photos.length)
                    }
                    aria-label="Previous photo"
                    className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full bg-ivory/90 text-ink-900 shadow-soft hover:bg-ivory"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndex((i) => (i + 1) % photos.length)}
                    aria-label="Next photo"
                    className="absolute right-3 flex h-10 w-10 items-center justify-center rounded-full bg-ivory/90 text-ink-900 shadow-soft hover:bg-ivory"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {photos.length > 1 && (
              <div className="mt-2 flex items-center justify-center gap-2">
                {photos.map((p, idx) => (
                  <button
                    key={p + idx}
                    type="button"
                    onClick={() => setIndex(idx)}
                    className={`overflow-hidden rounded-xl border-2 transition ${
                      idx === index
                        ? 'text-brand-500 scale-105'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={resolveMediaUrl(p)}
                      alt={`Thumbnail ${idx + 1}`}
                      className="h-12 w-14 object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RescuePhotoLightbox;

