import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Photo hero for module pages: deep-pine panel, photo fading in from the right,
 * glass badge, display title and an action area. `tone="danger"` tints it for emergencies.
 */
const PageBanner = ({
  image,
  imagePos = '50% 40%',
  badge,
  badgeIcon: BadgeIcon,
  title,
  subtitle,
  actions = null,
  backTo,
  backLabel = 'Back',
  tone = 'pine',
  className = '',
  children,
}) => (
  <header
    className={cn(
      'theme-pine hero-pine group relative isolate overflow-hidden rounded-3xl border border-white/10 shadow-soft-md',
      tone === 'danger' && '!bg-[#2A0F0F] [background-image:radial-gradient(900px_420px_at_10%_-10%,rgba(214,69,69,0.38),transparent_60%),radial-gradient(700px_420px_at_100%_100%,rgba(240,138,108,0.22),transparent_60%)]',
      className
    )}
  >
    <div className="dot-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />

    {image && (
      <>
        <img
          src={image}
          alt=""
          loading="eager"
          draggable="false"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover opacity-45 transition-transform duration-[1600ms] ease-out group-hover:scale-105 md:w-[58%] md:opacity-100"
          style={{
            objectPosition: imagePos,
            maskImage: 'linear-gradient(90deg, transparent 0%, #000 42%)',
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 42%)',
          }}
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#08201B] via-[#08201B]/80 to-transparent md:via-[#08201B]/55"
          aria-hidden="true"
        />
      </>
    )}

    <div className="relative flex min-h-[200px] flex-col justify-end gap-5 p-6 sm:min-h-[220px] sm:p-8">
      {backTo && (
        <Link
          to={backTo}
          className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/85 backdrop-blur-sm transition hover:bg-white/20"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>
      )}
      <div className="max-w-xl">
        {badge && (
          <span className="glass-dark mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white/90">
            {BadgeIcon && <BadgeIcon className="h-3.5 w-3.5" />}
            {badge}
          </span>
        )}
        <h1 className="font-display text-3xl font-semibold leading-[1.1] tracking-tight text-white text-balance sm:text-4xl">
          {title}
        </h1>
        {subtitle && <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      {children}
    </div>
  </header>
);

export default PageBanner;
