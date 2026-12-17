import { PawPrint } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from './Button';
import { EMPTY_ILLUSTRATIONS } from '../illustrations/EmptyIllustrations';

const EmptyState = ({
  illustration,
  icon: Icon = PawPrint,
  title = 'Nothing here yet',
  description = 'Once records are added, they will appear right here.',
  actionLabel,
  onAction,
  className = '',
}) => {
  const Illustration = illustration ? EMPTY_ILLUSTRATIONS[illustration] : null;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-surface-2/50 px-6 py-12 text-center',
        className
      )}
    >
      {Illustration ? (
        <Illustration className="mb-3 h-32 w-40" />
      ) : (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 shadow-soft-sm dark:bg-brand-900/50 dark:text-brand-300">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-xl font-bold text-ink-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-500">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
