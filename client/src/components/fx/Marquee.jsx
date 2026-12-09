import { cn } from '../../utils/cn';

/** Infinite, pause-on-hover ticker. Content is duplicated for a seamless loop. */
const Marquee = ({ children, className = '' }) => (
  <div
    className={cn('marquee-wrap relative overflow-hidden', className)}
    style={{
      maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
      WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
    }}
  >
    <div className="marquee-track flex items-center gap-3">
      <div className="flex shrink-0 items-center gap-3">{children}</div>
      <div className="flex shrink-0 items-center gap-3" aria-hidden="true">
        {children}
      </div>
    </div>
  </div>
);

export default Marquee;
