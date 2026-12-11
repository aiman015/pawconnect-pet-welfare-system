import { useEffect, useId, useRef, useState } from 'react';
import { Crop, ImagePlus, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import ImageCropper from './ImageCropper';
import { cn } from '../../utils/cn';
import { isValidImageFile } from '../../utils/validators';

const FileUpload = ({
  label = 'Upload Pet Photo',
  helperText = 'PNG, JPG, WEBP or GIF up to 5MB',
  value = null,
  onChange,
  error: externalError,
  maxSizeMB = 5,
  className = '',
  changeLabel = 'Change Photo',
  removeLabel = 'Remove',
  // Width / height of the saved picture (1 = square). When set, every new
  // photo opens in the Adjust view first so it can be moved and zoomed.
  cropAspect = null,
  compact = false,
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

  const handleFile = (file) => {
    if (!file) return;
    // A big photo is fine when it will be adjusted: the saved copy is small.
    const validation = isValidImageFile(file, cropAspect ? Math.max(maxSizeMB, 15) : maxSizeMB);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }
    setLocalError('');
    if (cropAspect && file.type !== 'image/gif') {
      openCropper(URL.createObjectURL(file), file.name, true);
      return;
    }
    onChange?.(file);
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

  // Clear the native input so picking the same file again still fires onChange.
  const resetNativeInput = () => {
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleChangeClick = (event) => {
    event.stopPropagation();
    inputRef.current?.click();
  };

  // Ctrl+V / Cmd+V an image straight into the upload box.
  const handlePaste = (event) => {
    const item = Array.from(event.clipboardData?.items || []).find(
      (entry) => entry.kind === 'file' && entry.type.startsWith('image/')
    );
    const file = item?.getAsFile();
    if (file) {
      event.preventDefault();
      handleFile(file);
    }
  };

  const handleClear = (event) => {
    event.stopPropagation();
    setLocalError('');
    resetNativeInput();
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
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onPaste={handlePaste}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const droppedFile = e.dataTransfer.files?.[0];
          handleFile(droppedFile);
        }}
        className={cn(
          cn('group relative flex cursor-pointer rounded-2xl border-2 border-dashed text-center transition duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25', compact ? 'min-h-[76px] flex-row items-center justify-center gap-3 p-3 text-left' : 'flex-col items-center justify-center p-5'),
          dragActive
            ? 'border-brand-500 bg-brand-50 text-brand-500'
            : error
            ? 'border-danger bg-danger-50/40'
            : 'border-ink-700/25 bg-surface-2/40 hover:border-brand-500/60 hover:bg-surface-2/70'
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            resetNativeInput();
          }}
        />

        {previewUrl ? (
          <div className="relative w-full overflow-hidden rounded-xl">
            <img
              src={previewUrl}
              alt="Selected preview"
              className={
                cropAspect
                  ? 'mx-auto h-52 max-w-full rounded-xl object-cover'
                  : compact ? 'h-16 w-16 shrink-0 rounded-lg object-cover' : 'mx-auto max-h-52 w-full rounded-xl object-cover'
              }
              style={cropAspect ? { aspectRatio: String(cropAspect) } : undefined}
            />
            <div
              className={
                cropAspect
                  ? 'mt-3 flex flex-wrap justify-center gap-1.5'
                  : 'absolute right-2.5 top-2.5 flex flex-wrap justify-end gap-1.5'
              }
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
                onClick={handleChangeClick}
                aria-label="Choose a different image"
                className="inline-flex items-center gap-1 rounded-xl bg-ink-900/80 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-brand-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {changeLabel}
              </button>
              <button
                type="button"
                onClick={handleClear}
                aria-label="Remove image"
                className="inline-flex items-center gap-1 rounded-xl bg-ink-900/80 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {removeLabel}
              </button>
            </div>
          </div>
        ) : (
          <div className={cn("flex flex-col items-center", compact ? "gap-1 py-1" : "py-3")}>
            <div className={cn("flex items-center justify-center rounded-2xl bg-ivory text-brand-500 shadow-soft-sm transition-transform group-hover:scale-105", compact ? "h-9 w-9 shrink-0" : "mb-3 h-12 w-12")}>
              {dragActive ? (
                <ImagePlus className="h-6 w-6" />
              ) : (
                <UploadCloud className="h-6 w-6" />
              )}
            </div>
            <p className={cn("font-bold text-ink-900", compact ? "text-xs" : "text-sm")}>
              Drop a photo here, or{' '}
              <span className="text-brand-500 underline decoration-brand-500/40 underline-offset-2">
                browse files
              </span>
            </p>
            {!compact && <p className="mt-1 text-xs text-ink-700">{helperText}</p>}
            <p className={cn("text-[11px] text-ink-700/80", compact ? "mt-0" : "mt-0.5")}>
              Tip: you can also paste an image here with Ctrl+V.
            </p>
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

