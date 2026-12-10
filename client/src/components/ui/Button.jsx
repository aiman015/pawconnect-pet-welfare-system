import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  primary:
    'btn-shine bg-gradient-to-b from-brand-400 to-brand-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-6px_rgba(31,111,92,0.55)] hover:from-brand-500 hover:to-brand-700 hover:shadow-glow-brand focus-visible:ring-brand-500/35',
  secondary:
    'bg-surface-2 text-brand-700 dark:text-brand-300 hover:bg-line/70 shadow-soft-xs focus-visible:ring-brand-500/25',
  accent:
    'btn-shine bg-gradient-to-b from-accent-300 to-accent-500 text-brand-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_6px_16px_-6px_rgba(212,160,74,0.6)] focus-visible:ring-accent-500/40',
  warmth:
    'btn-shine bg-gradient-to-b from-warmth-500 to-warmth-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_16px_-6px_rgba(227,111,79,0.6)] focus-visible:ring-warmth-500/40',
  outline:
    'border-[1.5px] border-line bg-surface text-ink-900 hover:border-brand-500 hover:bg-brand-50/60 dark:hover:bg-brand-900/40 focus-visible:ring-brand-500/25',
  ghost:
    'bg-transparent text-ink-700 hover:bg-surface-2 hover:text-ink-900 focus-visible:ring-ink-500/25',
  danger:
    'bg-danger text-white hover:bg-danger-hover shadow-soft-sm focus-visible:ring-danger/40',
  dark:
    'bg-brand-900 text-white hover:bg-brand-800 shadow-soft-sm focus-visible:ring-brand-500/35',
};

const SIZE_CLASSES = {
  xs: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-2xl',
};

const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      fullWidth = false,
      leftIcon = null,
      rightIcon = null,
      className = '',
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        whileTap={isDisabled ? undefined : { scale: 0.97 }}
        whileHover={isDisabled ? undefined : { y: -1 }}
        transition={{ duration: 0.14 }}
        className={cn(
          'inline-flex items-center justify-center font-bold tracking-wide transition-all duration-200 focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60',
          VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
          SIZE_CLASSES[size] || SIZE_CLASSES.md,
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!loading && rightIcon}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
