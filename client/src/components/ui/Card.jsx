import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { useSpotlight } from '../../hooks/useSpotlight';

const CARD_VARIANTS = {
  default: 'bg-surface border border-line shadow-soft-sm',
  subtle: 'bg-surface-2/75 border border-line shadow-soft-xs',
  elevated: 'bg-surface border border-line shadow-soft-md',
  glass: 'glass shadow-soft',
  brand: 'bg-brand-gradient text-white border border-brand-400/20 shadow-glow-brand',
};

export const Card = ({
  children,
  variant = 'default',
  hoverable = false,
  padding = 'p-6',
  className = '',
  ...props
}) => {
  const onMove = useSpotlight();
  const Component = hoverable ? motion.div : 'div';
  const hoverProps = hoverable
    ? {
        whileHover: { y: -3, transition: { duration: 0.18 } },
      }
    : {};

  return (
    <Component
      className={cn(
        'rounded-2xl transition-all duration-200',
        hoverable && 'spotlight hover:shadow-soft-lg hover:border-brand-300/60 dark:hover:border-brand-600/60',
        CARD_VARIANTS[variant] || CARD_VARIANTS.default,
        padding,
        className
      )}
      onMouseMove={hoverable ? onMove : undefined}
      {...hoverProps}
      {...props}
    >
      {children}
    </Component>
  );
};

export const CardHeader = ({ children, className = '' }) => (
  <div className={cn('mb-4 flex items-start justify-between gap-3', className)}>
    {children}
  </div>
);

export const CardBody = ({ children, className = '' }) => (
  <div className={cn('text-sm text-ink-700', className)}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div
    className={cn(
      'mt-5 flex items-center justify-between gap-3 border-t border-line pt-4',
      className
    )}
  >
    {children}
  </div>
);

export default Card;
