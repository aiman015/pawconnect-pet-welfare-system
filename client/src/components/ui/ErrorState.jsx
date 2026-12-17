import { AlertCircle, RotateCcw } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from './Button';

const ErrorState = ({
  title = 'Unable to load this section',
  message = 'Something went wrong while fetching data. Please try again.',
  onRetry,
  retryLabel = 'Retry',
  className = '',
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-danger/25 bg-danger-50/75 px-6 py-10 text-center dark:bg-danger/10',
        className
      )}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-100 text-danger dark:bg-danger/20">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-bold text-ink-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-700">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RotateCcw className="h-4 w-4" />}
          className="mt-5"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
};

export default ErrorState;
