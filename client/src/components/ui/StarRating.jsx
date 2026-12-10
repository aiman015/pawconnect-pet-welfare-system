import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

const StarRating = ({
  value = 0,
  max = 5,
  onChange,
  readOnly = false,
  size = 'md',
  showValue = false,
  className = '',
}) => {
  const [hovered, setHovered] = useState(0);
  const displayValue = hovered || value;
  const interactive = !readOnly && typeof onChange === 'function';

  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      <div
        className="inline-flex items-center gap-0.5"
        onMouseLeave={() => interactive && setHovered(0)}
      >
        {Array.from({ length: max }, (_, idx) => {
          const starNum = idx + 1;
          const filled = starNum <= Math.round(displayValue);
          return (
            <button
              key={starNum}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onChange(starNum)}
              onMouseEnter={() => interactive && setHovered(starNum)}
              aria-label={`Rate ${starNum} out of ${max}`}
              className={cn(
                'transition-transform',
                interactive
                  ? 'cursor-pointer hover:scale-110'
                  : 'cursor-default'
              )}
            >
              <Star
                className={cn(
                  SIZES[size] || SIZES.md,
                  filled
                    ? 'text-accent-500 text-accent-500'
                    : 'bg-surface-2 text-ink-700/35'
                )}
              />
            </button>
          );
        })}
      </div>
      {showValue && (
        <span className="ml-1 text-xs font-bold text-ink-700">
          {Number(value).toFixed(1)}
        </span>
      )}
    </div>
  );
};

export default StarRating;

