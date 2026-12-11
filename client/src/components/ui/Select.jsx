import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

const Select = forwardRef(
  (
    {
      label,
      error,
      helperText,
      options = [],
      placeholder,
      children,
      className = '',
      wrapperClassName = '',
      id,
      required = false,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;

    return (
      <div className={cn('w-full', wrapperClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="mb-1.5 block text-sm font-bold text-ink-900"
          >
            {label}
            {required && <span className="ml-1 text-danger">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            className={cn(
              'w-full appearance-none rounded-xl border-[1.5px] bg-surface px-4 py-2.5 pr-10 text-sm font-medium text-ink-900 transition-all duration-150 focus:outline-none focus:ring-4',
              error
                ? 'border-danger focus:border-danger focus:ring-danger/20'
                : 'border-line hover:border-brand-500/50 focus:border-brand-500 focus:ring-brand-500/15',
              className
            )}
            {...props}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.length > 0
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={Boolean(opt.disabled)}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
            aria-hidden="true"
          />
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

Select.displayName = 'Select';

export default Select;
