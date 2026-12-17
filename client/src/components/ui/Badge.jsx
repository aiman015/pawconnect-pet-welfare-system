import { cn } from '../../utils/cn';

const BADGE_VARIANTS = {
  default: 'bg-surface-2 text-ink-700 border-line',
  brand: 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-900/50 dark:text-brand-200 dark:border-brand-700',
  accent: 'bg-accent-50 text-accent-700 border-accent-300/70 dark:bg-accent-700/20 dark:text-accent-300 dark:border-accent-600/40',
  warmth: 'bg-warmth-50 text-warmth-700 border-warmth-300/70 dark:bg-warmth-700/20 dark:text-warmth-300 dark:border-warmth-600/40',
  success: 'bg-success-50 text-success-700 border-success/30 dark:bg-success/15 dark:text-success-100 dark:border-success/35',
  warning: 'bg-warning-50 text-warning-700 border-warning/35 dark:bg-warning/15 dark:text-accent-300 dark:border-warning/35',
  danger: 'bg-danger-50 text-danger-700 border-danger/30 dark:bg-danger/15 dark:text-danger-100 dark:border-danger/35',
  info: 'bg-info-50 text-info-700 border-info/30 dark:bg-info/15 dark:text-info-100 dark:border-info/35',
  // Care status aliases
  done: 'bg-success-50 text-success-700 border-success/30 dark:bg-success/15 dark:text-success-100 dark:border-success/35',
  upcoming: 'bg-accent-50 text-accent-700 border-accent-300/70 dark:bg-accent-700/20 dark:text-accent-300 dark:border-accent-600/40',
  overdue: 'bg-danger-100 text-danger-700 border-danger/35 dark:bg-danger/20 dark:text-danger-100 dark:border-danger/40',
};

const DOT_COLORS = {
  default: 'bg-ink-500',
  brand: 'bg-brand-500',
  accent: 'bg-accent-600',
  warmth: 'bg-warmth-500',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  done: 'bg-success',
  upcoming: 'bg-warning',
  overdue: 'bg-danger',
};

const SIZE_CLASSES = {
  sm: 'px-2.5 py-0.5 text-[11px]',
  md: 'px-3 py-1 text-xs',
};

const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  className = '',
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-bold tracking-wide',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.default,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            DOT_COLORS[variant] || DOT_COLORS.default
          )}
        />
      )}
      {children}
    </span>
  );
};

export default Badge;
