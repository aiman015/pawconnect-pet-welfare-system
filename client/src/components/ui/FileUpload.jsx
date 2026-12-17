import { useEffect, useId, useRef, useState } from 'react';
import { Crop, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import ImageCropper from './ImageCropper';
import { cn } from '../../utils/cn';
import { isValidImageFile } from '../../utils/validators';

// Makes a photo smaller (longest side 1600px, JPEG) until it fits maxSizeMB.
// Exported so other photo pickers (e.g. the rescue report form) can use it too.
export const shrinkImage = (file, maxSizeMB) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const limit = maxSizeMB * 1024 * 1024;
      let side = 1600;
      let quality = 0.85;
      const attempt = () => {
        const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.naturalWidth * k);
        canvas.height = Math.round(img.naturalHeight * k);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('shrink failed'));
            if (blob.size > limit && side > 600) {
              side -= 300;
              quality = Math.max(0.6, quality - 0.1);
              return attempt();
            }
            const base = String(file.name).replace(/\.[^.]+$/, '') || 'photo';
            return resolve(new File([blob], `${base}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          quality
        );
      };
      attempt();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable image'));
    };
    img.src = url;
  });

const FileUpload = ({
  label = 'Upload Pet Photo',
  helperText = 'PNG, JPG, WEBP or GIF up to 5MB',
  value = null,
  onChange,
  error: externalError,
  maxSizeMB = 5,
  className = '',
  compact = false,
  // Width / height of the saved picture (1 = square). When set, a new photo
  // opens in the Adjust view so it can be moved and zoomed, and an "Adjust"
  // button appears on the preview.
  cropAspect = null,
}) => {
  // { src, name, revoke } while the Adjust view is open
  const [cropSource, setCropSource] = useState(null);
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState('');
  const [previewUrl, setPreviewUrl] = useState(
    typeof value === 'string' ? value : null
  );

  useEffect(() => {
    if (typeof value === 'string') {
      setPreviewUrl(value);
      return undefined;
    }

    if (value instanceof File) {
      const objectUrl = URL.createObjectURL(value);
      setPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }

    setPreviewUrl(null);
    return undefined;
  }, [value]);

  const openCropper = (src, name, revoke = false) => {
    setCropSource({ src, name, revoke });
  };

  const closeCropper = () => {
    if (cropSource?.revoke) URL.revokeObjectURL(cropSource.src);
    setCropSource(null);
  };

  // Big phone photos are made smaller here, so the photo is always kept and
  // saved, even if Save is pressed without opening Adjust.
  const handleFile = async (file) => {
    if (!file) return;
    let picked = file;
    const isTooBig = picked.size > maxSizeMB * 1024 * 1024;
    if (isTooBig && picked.type !== 'image/gif' && picked.type.startsWith('image/')) {
      try {
        picked = await shrinkImage(picked, maxSizeMB);
      } catch {
        // keep the original; the size check below explains the problem
      }
    }
    const validation = isValidImageFile(picked, maxSizeMB);
    if (!validation.valid) {
      setLocalError(
        file.type === '' || /heic|heif/i.test(file.type || file.name)
          ? 'This photo format is not supported. Please choose a JPG or PNG photo.'
          : validation.error
      );
      return;
    }

    setLocalError('');
    onChange?.(picked);
    if (cropAspect && picked.type !== 'image/gif') {
      openCropper(URL.createObjectURL(picked), picked.name, true);
    }
  };

  const handleCropApply = (croppedFile) => {
    closeCropper();
    const check = isValidImageFile(croppedFile, maxSizeMB);
    if (!check.valid) {
      setLocalError(check.error);
      return;
    }
    onChange?.(croppedFile);
  };

  // Adjust the photo already shown (a new file or the saved one).
  const handleAdjustClick = (event) => {
    event.stopPropagation();
    if (value instanceof File) {
      openCropper(URL.createObjectURL(value), value.name, true);
    } else if (previewUrl) {
      const name = previewUrl.split('/').pop()?.split('?')[0] || 'photo.jpg';
      openCropper(previewUrl, name, false);
    }
  };

  const handleClear = (event) => {
    event.stopPropagation();
    setLocalError('');
    if (inputRef.current) inputRef.current.value = '';
    onChange?.(null);
  };

  const error = externalError || localError;

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-bold text-ink-900"
        >
          {label}
        </label>
      )}

      {cropSource ? (
        <div className="rounded-2xl border-2 border-brand-500/40 bg-surface-2/40 p-4">
          <p className="mb-3 text-center text-xs font-extrabold text-ink-900">
            Adjust your photo: drag to move it, zoom to fit, then press
            &ldquo;Use this photo&rdquo;
          </p>
          <ImageCropper
            src={cropSource.src}
            fileName={cropSource.name}
            aspect={cropAspect || 1}
            onCancel={closeCropper}
            onApply={handleCropApply}
          />
        </div>
      ) : (
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          handleFile(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          'group relative flex cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed text-center transition duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
          compact ? 'min-h-28 gap-4 p-3 sm:min-h-32 sm:p-4' : 'flex-col p-5',
          dragActive
            ? 'border-brand-500 bg-brand-50 text-brand-500'
            : error
              ? 'border-danger bg-danger-50/40'
              : 'border-ink-700/15 bg-surface-2/40 text-ink-700/70 hover:border-brand-500/60 hover:bg-surface-2/70'
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            // Clear it so picking the same file again still works.
            event.target.value = '';
          }}
        />

        {previewUrl ? (
          <div
            className={cn(
              'relative',
              compact
                ? 'flex w-full items-center gap-3 text-left'
                : 'w-full overflow-hidden rounded-xl'
            )}
          >
            <img
              src={previewUrl}
              alt="Selected preview"
              className={cn(
                'object-cover',
                compact
                  ? 'h-20 w-20 shrink-0 rounded-xl sm:h-24 sm:w-24'
                  : 'mx-auto max-h-52 w-full rounded-xl'
              )}
            />

            {compact && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink-900">
                  Profile photo selected
                </p>
                <p className="mt-1 text-xs text-ink-700">
                  Choose another photo or remove this one.
                </p>
              </div>
            )}

            <div
              className={cn(
                'flex gap-1.5',
                compact ? 'absolute right-1 top-1' : 'absolute right-2.5 top-2.5'
              )}
            >
              {cropAspect && (
                <button
                  type="button"
                  onClick={handleAdjustClick}
                  aria-label="Adjust, move or zoom the photo"
                  className="inline-flex items-center gap-1 rounded-xl bg-ink-900/80 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-brand-500"
                >
                  <Crop className="h-3.5 w-3.5" />
                  Adjust
                </button>
              )}
              <button
                type="button"
                onClick={handleClear}
                aria-label="Remove uploaded image"
                className="inline-flex items-center gap-1 rounded-xl bg-ink-900/80 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              'flex items-center',
              compact ? 'w-full gap-3 text-left' : 'flex-col py-3'
            )}
          >
            <div
              className={cn(
                'flex shrink-0 items-center justify-center rounded-2xl bg-ivory text-brand-500 shadow-soft-sm transition-transform group-hover:scale-105',
                compact ? 'h-11 w-11' : 'mb-3 h-12 w-12'
              )}
            >
              {dragActive ? (
                <ImagePlus className="h-6 w-6" />
              ) : (
                <UploadCloud className="h-6 w-6" />
              )}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-ink-900">
                Drop a photo here, or{' '}
                <span className="text-brand-500 underline underline-offset-2">
                  browse files
                </span>
              </p>
              <p className="mt-1 text-xs text-ink-700">{helperText}</p>
            </div>
          </div>
        )}
      </div>
      )}

      {error && (
        <p className="mt-1.5 text-xs font-semibold text-danger">{error}</p>
      )}
    </div>
  );
};

export default FileUpload;
