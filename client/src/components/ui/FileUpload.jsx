import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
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
}) => {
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

  const handleFile = (file) => {
    if (!file) return;
    const validation = isValidImageFile(file, maxSizeMB);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }
    setLocalError('');
    onChange?.(file);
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
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const droppedFile = e.dataTransfer.files?.[0];
          handleFile(droppedFile);
        }}
        className={cn(
          'group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
          dragActive
            ? 'text-brand-500 bg-brand-50'
            : error
            ? 'border-danger bg-danger-50/40'
            : 'text-ink-700/25 bg-surface-2/40 hover:border-brand-500/60 hover:bg-surface-2/70'
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {previewUrl ? (
          <div className="relative w-full overflow-hidden rounded-xl">
            <img
              src={previewUrl}
              alt="Selected preview"
              className="mx-auto max-h-52 w-full rounded-xl object-cover"
            />
            <button
              type="button"
              onClick={handleClear}
              aria-label="Remove uploaded image"
              className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-xl bg-ink-900/80 px-2.5 py-1.5 text-xs font-bold bg-ivory backdrop-blur-sm transition hover:bg-danger"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center py-3">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-ivory text-brand-500 shadow-soft-sm transition-transform group-hover:scale-105">
              {dragActive ? (
                <ImagePlus className="h-6 w-6" />
              ) : (
                <UploadCloud className="h-6 w-6" />
              )}
            </div>
            <p className="text-sm font-bold text-ink-900">
              Drop a photo here, or{' '}
              <span className="text-brand-500 underline text-brand-500/40 underline-offset-2">
                browse files
              </span>
            </p>
            <p className="mt-1 text-xs text-ink-700">{helperText}</p>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-semibold text-danger">{error}</p>
      )}
    </div>
  );
};

export default FileUpload;

