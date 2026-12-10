import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

const Stepper = ({ steps = [], currentStep = 0, className = '' }) => {
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-center justify-between gap-2">
        {steps.map((step, idx) => {
          const isDone = idx < currentStep;
          const isCurrent = idx === currentStep;
          const label = typeof step === 'string' ? step : step.label;
          const desc = typeof step === 'object' ? step.description : '';

          return (
            <div key={label || idx} className="relative flex flex-1 flex-col items-center text-center">
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={cn(
                    'absolute left-1/2 top-4 h-0.5 w-full transition-colors',
                    isDone ? 'bg-brand-500' : 'bg-line'
                  )}
                />
              )}
              <div
                className={cn(
                  'relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-all',
                  isDone
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : isCurrent
                    ? 'border-brand-500 bg-surface text-brand-700 ring-4 ring-brand-500/20 dark:text-brand-300'
                    : 'border-line bg-surface-2 text-ink-500'
                )}
              >
                {isDone ? <Check className="h-4 w-4" /> : idx + 1}
              </div>
              <span
                className={cn(
                  'mt-2 text-xs font-bold',
                  isCurrent
                    ? 'text-brand-700 dark:text-brand-300'
                    : isDone
                    ? 'text-ink-900'
                    : 'text-ink-500'
                )}
              >
                {label}
              </span>
              {desc && (
                <span className="mt-0.5 hidden text-[11px] text-ink-500 sm:block">
                  {desc}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Stepper;

