import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Badge from '../ui/Badge';
import PageBanner from './PageBanner';
import { cn } from '../../utils/cn';

const PageHeader = ({
  badge,
  badgeVariant = 'brand',
  title,
  subtitle,
  actions = null,
  backTo,
  backLabel = 'Back',
  banner = false,
  image,
  imagePos,
  className = '',
}) => {
  if (image) {
    return (
      <PageBanner
        image={image}
        imagePos={imagePos}
        badge={badge}
        title={title}
        subtitle={subtitle}
        actions={actions}
        backTo={backTo}
        backLabel={backLabel}
        className={cn('mb-6', className)}
      />
    );
  }
  return (
    <div
      className={cn(
        'mb-6 space-y-2',
        banner && 'theme-pine hero-pine relative overflow-hidden rounded-3xl border border-white/10 p-6 shadow-soft-md sm:p-8',
        className
      )}
    >
      {banner && <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />}
      {backTo && (
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 transition hover:text-brand-600 dark:hover:text-brand-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </Link>
      )}
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {badge && (
            <Badge variant={badgeVariant} dot className="mb-2">
              {badge}
            </Badge>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 max-w-2xl text-sm text-ink-500">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;

