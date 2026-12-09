import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

const SIZE_MAP = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

const TONE_CHIP = {
  brand: 'bg-brand-500 text-white shadow-[0_10px_24px_-8px_rgba(31,111,92,0.7)]',
  danger: 'bg-danger text-white shadow-[0_10px_24px_-8px_rgba(214,69,69,0.7)]',
  warm: 'bg-warmth-500 text-white shadow-[0_10px_24px_-8px_rgba(227,111,79,0.7)]',
  gold: 'bg-accent-500 text-brand-900 shadow-[0_10px_24px_-8px_rgba(212,160,74,0.7)]',
};

let scrollLocks = 0;
const lockScroll = () => {
  scrollLocks += 1;
  document.body.style.overflow = 'hidden';
};
const unlockScroll = () => {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) document.body.style.overflow = '';
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Premium dialog: portal, blurred backdrop, spring entrance, optional photo header,
 * swipe-down-to-close handle on phones, focus trap + focus restore, Escape to close.
 *
 * Extra props (all optional): image, imagePos, eyebrow, icon, tone, bare.
 */
const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer = null,
  size = 'md',
  closeOnBackdrop = true,
  mobileDrawer = true,
  className = '',
  image,
  imagePos = '50% 40%',
  eyebrow,
  icon: Icon,
  tone = 'brand',
  bare = false,
}) => {
  const reduced = useReducedMotion();
  const panelRef = useRef(null);
  const returnFocusRef = useRef(null);
  const dragControls = useDragControls();
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    returnFocusRef.current = document.activeElement;
    lockScroll();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const nodes = panelRef.current.querySelectorAll(FOCUSABLE);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    const t = setTimeout(() => {
      const el = panelRef.current;
      if (!el) return;
      const firstField = el.querySelector('input, select, textarea');
      (firstField || el).focus({ preventScroll: true });
    }, 60);

    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKeyDown);
      unlockScroll();
      returnFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  const hasHeader = !bare && (title || onClose);

  const closeButton = (cls) =>
    onClose && (
      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialog"
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition focus-visible:ring-2 focus-visible:ring-brand-400',
          cls
        )}
      >
        <X className="h-[18px] w-[18px]" />
      </button>
    );

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className={cn(
            'fixed inset-0 z-[70] flex justify-center',
            mobileDrawer ? 'items-end p-0 sm:items-center sm:p-6' : 'items-center p-4'
          )}
        >
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
            onClick={closeOnBackdrop ? onClose : undefined}
            className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(31,111,92,0.38),rgba(5,22,18,0.82))] backdrop-blur-md"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 56, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.97 }}
            transition={reduced ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 340, mass: 0.9 }}
            drag={mobileDrawer && !reduced ? 'y' : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.55 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 700) onClose?.();
            }}
            className={cn(
              'relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden border border-white/10 bg-surface outline-none',
              'shadow-[0_40px_120px_-30px_rgba(5,22,18,0.75),0_0_0_1px_rgba(255,255,255,0.04)]',
              mobileDrawer ? 'rounded-t-[28px] sm:rounded-[28px]' : 'rounded-[28px]',
              SIZE_MAP[size] || SIZE_MAP.md,
              className
            )}
          >
            {/* swipe handle (phones) */}
            {mobileDrawer && (
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className={cn(
                  'absolute inset-x-0 top-0 z-20 flex h-7 touch-none cursor-grab justify-center pt-2 sm:hidden',
                  'active:cursor-grabbing'
                )}
                aria-hidden="true"
              >
                <span className={cn('h-1.5 w-11 rounded-full', image ? 'bg-white/60' : 'bg-ink-300/70')} />
              </div>
            )}

            {/* header */}
            {hasHeader && image && (
              <div className="relative h-40 shrink-0 overflow-hidden sm:h-48">
                <img
                  src={image}
                  alt=""
                  draggable="false"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="absolute inset-0 h-full w-full scale-105 object-cover"
                  style={{ objectPosition: imagePos }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#06201A] via-[#06201A]/55 to-[#06201A]/10" />
                <div className="absolute right-3 top-3 z-10">
                  {closeButton('bg-black/35 text-white backdrop-blur-md hover:bg-black/55')}
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  {eyebrow && (
                    <span className="glass-dark mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-white/90">
                      {Icon && <Icon className="h-3.5 w-3.5" />}
                      {eyebrow}
                    </span>
                  )}
                  {title && (
                    <h3 id={titleId} className="font-display text-2xl font-semibold leading-tight text-white text-balance">
                      {title}
                    </h3>
                  )}
                  {subtitle && <p className="mt-1 text-sm text-white/75">{subtitle}</p>}
                </div>
              </div>
            )}

            {hasHeader && !image && (
              <div className="relative shrink-0 border-b border-line bg-gradient-to-b from-surface-2/80 to-surface px-6 pb-4 pt-6 sm:px-7">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-400 via-accent-500 to-warmth-500" />
                <div className="flex items-start gap-4">
                  {Icon && (
                    <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', TONE_CHIP[tone] || TONE_CHIP.brand)}>
                      <Icon className="h-6 w-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    {eyebrow && <p className="mb-0.5 text-[11px] font-bold text-brand-600 dark:text-brand-300">{eyebrow}</p>}
                    {title && (
                      <h3 id={titleId} className="font-display text-xl font-semibold leading-snug text-ink-900 sm:text-[22px]">
                        {title}
                      </h3>
                    )}
                    {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
                  </div>
                  {closeButton('bg-surface-2 text-ink-500 hover:bg-line hover:text-ink-900')}
                </div>
              </div>
            )}

            {bare && onClose && (
              <div className="absolute right-3 top-3 z-20">
                {closeButton('text-ink-500 hover:bg-surface-2 hover:text-ink-900')}
              </div>
            )}

            {/* body */}
            <div
              className={cn(
                'min-h-0 flex-1 overflow-y-auto overscroll-contain text-ink-900',
                bare ? 'px-6 pb-2 pt-8 sm:px-8' : 'px-6 py-5 sm:px-7'
              )}
            >
              {children}
            </div>

            {/* footer */}
            {footer && (
              <div className="flex shrink-0 flex-col-reverse items-stretch gap-2.5 border-t border-line bg-surface/90 px-6 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-end sm:px-7">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default Modal;
