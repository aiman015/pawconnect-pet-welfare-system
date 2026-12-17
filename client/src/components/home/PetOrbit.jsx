import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, HeartPulse } from 'lucide-react';
import { IMAGES } from '../../constants/images';
import { cn } from '../../utils/cn';

const SLIDES = [
  { id: 'adopt', img: IMAGES.CAT_FAMILY, pos: '50% 38%', tag: 'Adopt', title: 'Find a pet that fits your home', to: '/adoption' },
  { id: 'care', img: IMAGES.CAT_WHITE, pos: '45% 62%', tag: 'Care', title: 'Reminders so no vaccine is missed', to: '/care-guide' },
  { id: 'guides', img: IMAGES.RABBIT_MEADOW, pos: '55% 55%', tag: 'Guides', title: 'Care guides for seven species', to: '/care-guide' },
  { id: 'vets', img: IMAGES.VET_PUPPY, pos: '42% 45%', tag: 'Vets', title: 'Book a vet and pick a free slot', to: '/vets' },
  { id: 'rescue', img: IMAGES.INJURED_DOG, pos: '30% 42%', tag: 'Rescue', title: 'Follow every rescue to recovery', to: '/rescue' },
  { id: 'foster', img: IMAGES.FAMILY_WALK, pos: '55% 45%', tag: 'Family', title: 'Foster or adopt as a family', to: '/adoption' },
  { id: 'together', img: IMAGES.DOG_CAT_PLAY, pos: '50% 55%', tag: 'Community', title: 'One platform for every companion', to: '/register' },
  { id: 'litters', img: IMAGES.CAT_FAMILY, pos: '50% 38%', tag: 'Foster', title: 'Foster homes for mothers and kittens', to: '/volunteer' },
];

const INTERVAL = 4600;

/**
 * Circular photo showcase: spinning gradient ring, cross-fading photos with a slow zoom,
 * pets orbiting around it (click one to jump), mouse parallax, and floating glass chips.
 * Sized with container-query units so it scales from phone to desktop.
 */
const PetOrbit = ({ showCaption = true, showChips = true, className = '' }) => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const stageRef = useRef(null);
  const frameRef = useRef(0);

  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => setActive((a) => (a + 1) % SLIDES.length), INTERVAL);
    return () => clearInterval(t);
  }, [paused, active]);

  const onMove = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${(-ny * 8).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(nx * 10).toFixed(2)}deg`);
      el.style.setProperty('--px', `${(nx * -14).toFixed(1)}px`);
      el.style.setProperty('--py', `${(ny * -14).toFixed(1)}px`);
    });
  };
  const onLeave = () => {
    const el = stageRef.current;
    if (el) ['--rx', '--ry', '--px', '--py'].forEach((k) => el.style.setProperty(k, '0'));
    setPaused(false);
  };

  const current = SLIDES[active];
  const n = SLIDES.length;

  return (
    <div
      className={cn('relative mx-auto w-full max-w-[540px]', paused && 'orbit-paused', className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={onLeave}
      onMouseMove={onMove}
    >
      <div
        ref={stageRef}
        className="relative aspect-square w-full select-none"
        style={{ containerType: 'inline-size' }}
      >
        {/* soft glow */}
        <div aria-hidden="true" className="absolute inset-[8%] rounded-full bg-brand-400/30 blur-3xl" />

        {/* orbit guide */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/20"
          style={{ width: '84cqw', height: '84cqw' }}
        />

        {/* orbiting thumbnails */}
        <div className="orbit-spin absolute inset-0">
          {SLIDES.map((s, i) => {
            const angle = (360 / n) * i - 90;
            const on = i === active;
            return (
              <div
                key={s.id}
                className="absolute left-1/2 top-1/2"
                style={{ transform: `rotate(${angle}deg) translateX(42cqw)` }}
              >
                <div style={{ transform: `rotate(${-angle}deg)` }}>
                  <div className="orbit-counter">
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      aria-label={`Show ${s.tag}`}
                      aria-pressed={on}
                      className={cn(
                        'absolute overflow-hidden rounded-full border-2 transition-all duration-300 focus:outline-none',
                        on
                          ? 'scale-110 border-accent-400 shadow-[0_0_0_5px_rgba(227,184,102,0.28),0_12px_30px_-8px_rgba(0,0,0,0.6)]'
                          : 'border-white/40 opacity-90 hover:scale-110 hover:border-white'
                      )}
                      style={{ width: '14cqw', height: '14cqw', left: '-7cqw', top: '-7cqw' }}
                    >
                      <img
                        src={s.img}
                        alt=""
                        loading="lazy"
                        draggable="false"
                        className="h-full w-full object-cover"
                        style={{ objectPosition: s.pos }}
                      />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* centre: ring + photos */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            width: '64cqw',
            height: '64cqw',
            transform: 'translate(-50%, -50%) perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
            transition: 'transform 0.25s ease-out',
          }}
        >
          <div
            aria-hidden="true"
            className="ring-spin absolute inset-0 rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, #8FE3C4, #E3B866, #F08A6C, #34A885, #8FE3C4)',
            }}
          />
          <div
            className="absolute overflow-hidden rounded-full bg-[#08201B] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)]"
            style={{ inset: '1.4cqw' }}
          >
            {SLIDES.map((s, i) => (
              <img
                key={s.id}
                src={s.img}
                alt={i === active ? s.title : ''}
                draggable="false"
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  objectPosition: s.pos,
                  opacity: i === active ? 1 : 0,
                  transform:
                    i === active
                      ? 'translate(var(--px, 0px), var(--py, 0px)) scale(1.12)'
                      : 'translate(0, 0) scale(1.28)',
                  transition: 'opacity 1000ms ease, transform 6500ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            ))}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
            <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_60px_rgba(0,0,0,0.35)]" />
          </div>
        </div>

        {/* floating chips */}
        {showChips && (
          <>
            <div
              className="float-slow glass-dark absolute left-[-1%] top-[10%] hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex"
              aria-hidden="true"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500/25 text-accent-300">
                <BellRing className="h-4 w-4" />
              </span>
              <span className="text-left">
                <span className="block text-[11px] font-semibold text-white/60">Next reminder</span>
                <span className="block text-sm font-bold text-white">Rabies booster</span>
              </span>
            </div>
            <div
              className="float-slow glass-dark absolute bottom-[26%] right-[-2%] hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex"
              style={{ animationDelay: '1.6s' }}
              aria-hidden="true"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success/25 text-[#7BE0B0]">
                <HeartPulse className="h-4 w-4" />
              </span>
              <span className="text-left">
                <span className="block text-[11px] font-semibold text-white/60">Wellness score</span>
                <span className="block text-sm font-bold text-white">Excellent</span>
              </span>
            </div>
          </>
        )}
      </div>

      {showCaption && (
        <div className="relative z-10 mt-1 flex justify-center px-2">
          <div
            key={current.id}
            className="pop-in glass-dark w-full max-w-[380px] overflow-hidden rounded-2xl text-left shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]"
            aria-live="polite"
          >
            <div className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-accent-300">{current.tag}</span>
                <p className="mt-0.5 truncate font-display text-base font-semibold text-white">{current.title}</p>
              </div>
              <Link
                to={current.to}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white/12 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/25"
              >
                Open
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="h-[3px] bg-white/10">
              <div key={`bar-${active}`} className="bar-fill h-full bg-gradient-to-r from-brand-300 to-accent-500" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PetOrbit;
