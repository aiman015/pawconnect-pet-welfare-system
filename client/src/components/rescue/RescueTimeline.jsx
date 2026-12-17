import { Check } from 'lucide-react';
import { RESCUE_STATUS_STEPS } from './rescueConstants';
import { cn } from '../../utils/cn';

const RescueTimeline = ({ currentStatus = 'reported', compact = false }) => {
  const currentIdx = Math.max(
    0,
    RESCUE_STATUS_STEPS.findIndex((s) => s.key === currentStatus)
  );

  if (compact) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-ink-700">Rescue Pipeline</span>
          <span className="text-brand-500">
            {RESCUE_STATUS_STEPS[currentIdx]?.label} ({currentIdx + 1}/
            {RESCUE_STATUS_STEPS.length})
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {RESCUE_STATUS_STEPS.map((step, idx) => {
            const isDone = idx < currentIdx || currentStatus === 'resolved';
            const isCurrent = idx === currentIdx && currentStatus !== 'resolved';
            return (
              <div
                key={step.key}
                title={step.label}
                className={cn(
                  'h-2 rounded-full transition-colors',
                  isDone
                    ? 'bg-success-700'
                    : isCurrent
                    ? 'bg-brand-500'
                    : 'bg-surface-2'
                )}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-[660px] items-start justify-between gap-2">
        {RESCUE_STATUS_STEPS.map((step, idx) => {
          const isDone = idx < currentIdx || (idx === currentIdx && currentStatus === 'resolved');
          const isCurrent = idx === currentIdx && currentStatus !== 'resolved';

          return (
            <div
              key={step.key}
              className="relative flex flex-1 flex-col items-center text-center"
            >
              {idx < RESCUE_STATUS_STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className={cn(
                    'absolute left-1/2 top-4 h-0.5 w-full',
                    idx < currentIdx ? 'bg-success-700' : 'bg-surface-2'
                  )}
                />
              )}

              <div
                className={cn(
                  'relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-extrabold transition',
                  isDone
                    ? 'border-success-700 bg-success-700 text-ivory'
                    : isCurrent
                    ? 'border-brand-500 bg-brand-500 text-ivory ring-4 ring-brand-500/20'
                    : 'border-ink-700/20 bg-ivory text-ink-700'
                )}
              >
                {isDone ? <Check className="h-4 w-4" /> : idx + 1}
              </div>

              <span
                className={cn(
                  'mt-2 px-1 text-[11px] font-bold leading-tight',
                  isCurrent
                    ? 'text-brand-600 dark:text-brand-300'
                    : isDone
                    ? 'text-success-700'
                    : 'text-ink-700/70'
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RescueTimeline;

