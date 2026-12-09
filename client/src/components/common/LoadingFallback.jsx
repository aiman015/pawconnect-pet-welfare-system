import { motion } from 'framer-motion';

const LoadingFallback = ({ message = 'Preparing cozy spaces for your pets…' }) => {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <motion.div
        animate={{ y: [0, -8, 0], scale: [1, 1.05, 1] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl text-brand-500/10 text-brand-500 shadow-soft-sm"
      >
        <svg viewBox="0 0 64 64" className="h-9 w-9 fill-current" aria-hidden="true">
          <circle cx="20" cy="23" r="5" />
          <circle cx="32" cy="17" r="5" />
          <circle cx="44" cy="23" r="5" />
          <path d="M32 27c-8.5 0-15 7.2-15 13.5 0 4.8 3.8 7.5 8.5 7.5 2.7 0 4.2-.8 6.5-.8s3.8.8 6.5.8c4.7 0 8.5-2.7 8.5-7.5C47 34.2 40.5 27 32 27z" />
        </svg>
      </motion.div>
      <p className="font-display text-lg font-semibold text-ink-900">
        PawConnect
      </p>
      <p className="mt-1 text-sm text-ink-700">{message}</p>
      <div className="mt-4 flex gap-1.5">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="h-2 w-2 rounded-full bg-brand-500"
            animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: dot * 0.18,
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default LoadingFallback;

