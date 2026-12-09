import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-7 w-7 border-[3px]',
  lg: 'h-11 w-11 border-4',
};

export const Spinner = ({ size = 'md', className = '', label = 'Loading' }) => {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn(
        'inline-block animate-spin rounded-full border-brand-500/25 border-t-brand-500',
        SIZES[size] || SIZES.md,
        className
      )}
    />
  );
};

export default Spinner;

