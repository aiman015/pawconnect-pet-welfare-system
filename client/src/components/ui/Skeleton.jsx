import { cn } from '../../utils/cn';

export const Skeleton = ({ className = '', rounded = 'rounded-xl' }) => (
  <div
    aria-hidden="true"
    className={cn('animate-shimmer bg-surface-2', rounded, className)}
  />
);

export const SkeletonCard = ({ className = '' }) => (
  <div
    className={cn(
      'rounded-2xl border border-line bg-surface p-5 shadow-soft-sm',
      className
    )}
  >
    <Skeleton className="mb-4 h-44 w-full rounded-xl" />
    <Skeleton className="mb-2 h-5 w-2/3" />
    <Skeleton className="mb-4 h-4 w-1/2" />
    <div className="flex gap-2">
      <Skeleton className="h-6 w-16 rounded-full" />
      <Skeleton className="h-6 w-20 rounded-full" />
    </div>
  </div>
);

export const SkeletonRow = ({ className = '' }) => (
  <div className={cn('flex items-center gap-3 py-2', className)}>
    <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  </div>
);

export default Skeleton;
