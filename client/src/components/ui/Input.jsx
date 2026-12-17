import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

const Input = forwardRef(
  (
    {
      label,
      error,
      helperText,
      leftIcon = null,
      rightIcon = null,
      className = '',
      wrapperClassName = '',
      id,
      required = false,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className={cn('w-full', wrapperClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-sm font-bold text-ink-900"
          >
            {label}
            {required && <span className="ml-1 text-danger">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 text-ink-500">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={cn(
              'w-full rounded-xl border-[1.5px] bg-surface px-4 py-2.5 text-sm font-medium text-ink-900 placeholder:text-ink-500/70 transition-all duration-150 focus:outline-none focus:ring-4',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              error
                ? 'border-danger focus:border-danger focus:ring-danger/20'
                : 'border-line hover:border-brand-500/50 focus:border-brand-500 focus:ring-brand-500/15',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3.5 text-ink-500">{rightIcon}</span>
          )}
        </div>
        {error ? (
          <p className="mt-1.5 text-xs font-semibold text-danger">{error}</p>
        ) : helperText ? (
          <p className="mt-1.5 text-xs text-ink-500">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
