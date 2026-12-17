import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

const Textarea = forwardRef(
  (
    {
      label,
      error,
      helperText,
      rows = 4,
      maxLength,
      value,
      className = '',
      wrapperClassName = '',
      id,
      required = false,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div className={cn('w-full', wrapperClassName)}>
        {label && (
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-sm font-bold text-ink-900"
          >
            {label}
            {required && <span className="ml-1 text-danger">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          maxLength={maxLength}
          value={value}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full rounded-xl border-[1.5px] bg-surface px-4 py-3 text-sm font-medium text-ink-900 placeholder:text-ink-500/70 transition-all duration-150 focus:outline-none focus:ring-4',
            error
              ? 'border-danger focus:border-danger focus:ring-danger/20'
              : 'border-line hover:border-brand-500/50 focus:border-brand-500 focus:ring-brand-500/15',
            className
          )}
          {...props}
        />
        <div className="mt-1.5 flex items-center justify-between gap-2">
          {error ? (
            <p className="text-xs font-semibold text-danger">{error}</p>
          ) : helperText ? (
            <p className="text-xs text-ink-500">{helperText}</p>
          ) : (
            <span />
          )}
          {maxLength && (
            <span className="text-xs font-medium text-ink-500">
              {currentLength}/{maxLength}
            </span>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export default Textarea;
