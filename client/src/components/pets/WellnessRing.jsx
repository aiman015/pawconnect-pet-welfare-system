import { motion } from 'framer-motion';
import { COLORS } from '../../constants/theme';
import { cn } from '../../utils/cn';

const WellnessRing = ({
  score = 75,
  label = 'Good',
  size = 76,
  strokeWidth = 7,
  showLabel = true,
  className = '',
}) => {
  const safeScore = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;

  const ringColor =
    safeScore >= 80
      ? COLORS.success
      : safeScore >= 55
      ? COLORS.accent
      : COLORS.danger;

  const labelTone =
    safeScore >= 80
      ? 'text-success-700'
      : safeScore >= 55
      ? 'text-ink-900'
      : 'text-danger';

  return (
    <div className={cn('inline-flex flex-col items-center', className)}>
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={COLORS.surface2}
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="font-display text-base font-extrabold text-ink-900">
            {safeScore}
          </span>
          <span className="text-[9px] font-bold uppercase tracking-wider text-ink-700">
            /100
          </span>
        </div>
      </div>
      {showLabel && (
        <span className={cn('mt-1 text-[11px] font-extrabold', labelTone)}>
          {label}
        </span>
      )}
    </div>
  );
};

export default WellnessRing;

