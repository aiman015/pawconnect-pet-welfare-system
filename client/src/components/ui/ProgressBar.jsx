import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { cn } from '../../utils/cn';

const BAR_COLORS = {
  brand: 'bg-brand-500',
  accent: 'bg-accent-500',
  warmth: 'bg-warmth-500',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
};

const SIZE_HEIGHTS = {
  sm: 'h-2',
  md: 'h-3',
  lg: 'h-4',
};

const ProgressBar = ({
  value = 0,
  max = 100,
  label,
  showPercentage = true,
  variant = 'brand',
  size = 'md',
  className = '',
}) => {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));
  const trackRef = useRef(null);
  const inView = useInView(trackRef, { once: true, amount: 'all' });
  const reduceMotion = useReducedMotion();

  return (
    <div className={cn('w-full', className)}>
      {(label || showPercentage) && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
          <span className="text-ink-900">{label}</span>
          {showPercentage && <span className="text-ink-500">{percent}%</span>}
        </div>
      )}
      <div
        ref={trackRef}
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          'w-full overflow-hidden rounded-full bg-surface-2',
          SIZE_HEIGHTS[size] || SIZE_HEIGHTS.md
        )}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: inView || reduceMotion ? `${percent}%` : 0 }}
          transition={{ duration: reduceMotion ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'h-full rounded-full',
            BAR_COLORS[variant] || BAR_COLORS.brand
          )}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
