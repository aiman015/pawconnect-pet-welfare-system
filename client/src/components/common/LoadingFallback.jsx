import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

// Shown only if loading takes longer than a moment: quick loads show nothing at
// all instead of flashing this screen for a split second.
const SHOW_AFTER_MS = 350;

const TIPS = [
  'Fluffing the pillows…',
  'Filling the water bowls…',
  'Waking up the puppies…',
  'Warming up the cat beds…',
];

const PawPrint = ({ className = '' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="20" cy="23" r="5" />
    <circle cx="32" cy="17" r="5" />
    <circle cx="44" cy="23" r="5" />
    <path d="M32 27c-8.5 0-15 7.2-15 13.5 0 4.8 3.8 7.5 8.5 7.5 2.7 0 4.2-.8 6.5-.8s3.8.8 6.5.8c4.7 0 8.5-2.7 8.5-7.5C47 34.2 40.5 27 32 27z" />
  </svg>
);

// A small round puppy face drawn for PawConnect, with blinking eyes and a wagging ear.
const PuppyFace = () => (
  <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
    <motion.ellipse
      cx="28" cy="50" rx="15" ry="26" fill="#14503F"
      style={{ originX: '28px', originY: '28px' }}
      animate={{ rotate: [0, -14, 0] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
    />
    <ellipse cx="92" cy="50" rx="15" ry="26" fill="#14503F" />
    <circle cx="60" cy="62" r="40" fill="#F6EBDD" />
    <ellipse cx="60" cy="80" rx="22" ry="16" fill="#FFF9F1" />
    <motion.g
      animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
      transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.45, 0.5, 0.55, 1] }}
      style={{ originY: '56px' }}
    >
      <circle cx="44" cy="56" r="5.5" fill="#1D2B24" />
      <circle cx="76" cy="56" r="5.5" fill="#1D2B24" />
      <circle cx="46" cy="54" r="1.6" fill="#fff" />
      <circle cx="78" cy="54" r="1.6" fill="#fff" />
    </motion.g>
    <ellipse cx="60" cy="72" rx="7" ry="5" fill="#1D2B24" />
    <path d="M60 77 q0 7 -7 8 M60 77 q0 7 7 8" stroke="#1D2B24" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <motion.path
      d="M56 86 q4 10 8 0 z" fill="#E36F70"
      animate={{ scaleY: [1, 1.25, 1] }}
      transition={{ duration: 0.9, repeat: Infinity }}
      style={{ originY: '86px' }}
    />
    <circle cx="36" cy="72" r="5" fill="#F4B7A8" opacity="0.6" />
    <circle cx="84" cy="72" r="5" fill="#F4B7A8" opacity="0.6" />
  </svg>
);

const LoadingFallback = ({ message = 'Preparing cozy spaces for your pets…' }) => {
  const [visible, setVisible] = useState(false);
  const [tip, setTip] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!visible) return undefined;
    const id = setInterval(() => setTip((n) => (n + 1) % TIPS.length), 1600);
    return () => clearInterval(id);
  }, [visible]);

  if (!visible) return <div className="min-h-screen" aria-busy="true" />;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-ivory px-6"
    >
      {/* soft glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/10 blur-3xl" />

      <div className="relative flex flex-col items-center text-center">
        {/* puppy in a bouncing circle */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative h-32 w-32 rounded-full bg-surface p-2 shadow-soft-lg ring-4 ring-brand-500/15"
        >
          <PuppyFace />
        </motion.div>
        {/* shadow that shrinks as the puppy jumps */}
        <motion.div
          animate={{ scaleX: [1, 0.75, 1], opacity: [0.25, 0.12, 0.25] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          className="mt-3 h-2.5 w-24 rounded-full bg-ink-900"
        />

        <p className="mt-6 font-display text-2xl font-bold text-ink-900">PawConnect</p>
        <p className="mt-1 text-sm text-ink-700">{message}</p>

        {/* paw prints walking across */}
        <div className="mt-6 flex items-end gap-3 text-brand-500">
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.span
              key={i}
              className={i % 2 ? 'mb-2' : ''}
              animate={{ opacity: [0.15, 1, 0.15], scale: [0.8, 1, 0.8] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.22 }}
            >
              <PawPrint className="h-5 w-5 rotate-90 fill-current" />
            </motion.span>
          ))}
        </div>

        <motion.p
          key={tip}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 text-xs font-semibold text-ink-500"
        >
          {TIPS[tip]}
        </motion.p>
      </div>
    </motion.div>
  );
};

export default LoadingFallback;
