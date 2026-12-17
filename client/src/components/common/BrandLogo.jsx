import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

const BrandLogo = ({
  className = '',
  showTagline = false,
  compact = false,
  to = '/',
}) => {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-2.5 focus:outline-none',
        className
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-soft-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
        <svg
          viewBox="0 0 64 64"
          className="h-6 w-6 fill-current"
          aria-hidden="true"
        >
          <circle cx="20" cy="23" r="5" />
          <circle cx="32" cy="17" r="5" />
          <circle cx="44" cy="23" r="5" />
          <path d="M32 27c-8.5 0-15 7.2-15 13.5 0 4.8 3.8 7.5 8.5 7.5 2.7 0 4.2-.8 6.5-.8s3.8.8 6.5.8c4.7 0 8.5-2.7 8.5-7.5C47 34.2 40.5 27 32 27z" />
        </svg>
      </span>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-xl font-bold tracking-tight text-ink-900">
            Paw<span className="text-brand-600 dark:text-brand-300 [.theme-pine_&]:text-brand-200">Connect</span>
          </span>
          {showTagline && (
            <span className="mt-0.5 whitespace-nowrap text-[11px] font-semibold tracking-wide text-ink-500">
              Pet Welfare &amp; Care
            </span>
          )}
        </div>
      )}
    </Link>
  );
};

export default BrandLogo;
