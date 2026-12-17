import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { IMAGES } from '../../constants/images';

const STEPS = [
  {
    image: IMAGES.PUP_BERNESE,
    title: 'Set up a pet passport',
    desc: 'Add vaccinations, allergies and daily routines once. Reminders and the emergency summary use them from then on.',
  },
  {
    image: IMAGES.VET_CHECK,
    title: 'Book a vet or report an animal',
    desc: 'Pick a free clinic slot, or drop a pin for a stray. A rescuer, vet or shelter can take the case.',
  },
  {
    image: IMAGES.ADOPTION,
    title: 'Follow the recovery',
    desc: 'Every status change is logged on a timeline. Sponsor treatment, then watch the pet move toward adoption.',
  },
];

const HowItWorks = () => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const reduce = useReducedMotion();
  const show = inView || reduce;
  const timing = (delay, duration = 0.5) => (reduce ? { duration: 0 } : { delay, duration });

  return (
    <div ref={ref} className="relative">
      {/* Path between the steps (wide screens) */}
      <div aria-hidden="true" className="absolute left-[16.667%] right-[16.667%] top-24 hidden h-0.5 md:block">
        <motion.div
          className="h-full origin-left bg-brand-500"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: show ? 1 : 0 }}
          transition={timing(0.2, 1.2)}
        />
        {!reduce && inView && (
          <motion.span
            className="absolute -top-[5px] -ml-1.5 h-3 w-3 rounded-full bg-accent-500"
            initial={{ left: '0%', opacity: 0 }}
            animate={{ left: ['0%', '100%'], opacity: [0, 1, 1, 0] }}
            transition={{ delay: 1.5, duration: 3, repeat: Infinity, repeatDelay: 0.6, ease: 'linear' }}
          />
        )}
      </div>

      <ol className="grid gap-8 md:grid-cols-3 md:gap-0">
        {STEPS.map((step, i) => (
          <li key={step.title} className="group relative flex items-start gap-5 md:flex-col md:items-center md:px-5 md:text-center">
            {/* Path to the next step (phones) */}
            {i < STEPS.length - 1 && (
              <motion.span
                aria-hidden="true"
                className="absolute left-10 top-10 h-[calc(100%+2rem)] w-0.5 origin-top bg-brand-500 md:hidden"
                initial={{ scaleY: 0 }}
                animate={{ scaleY: show ? 1 : 0 }}
                transition={timing(0.3 + i * 0.45)}
              />
            )}

            <motion.div
              className="relative z-10 shrink-0"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={show ? { scale: 1, opacity: 1 } : undefined}
              transition={timing(0.2 + i * 0.55)}
            >
              <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-surface shadow-soft-md transition duration-300 group-hover:shadow-soft-lg motion-safe:group-hover:-translate-y-1.5 md:h-48 md:w-48">
                <img
                  src={step.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-110"
                />
              </div>
              <span className="absolute -bottom-2 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white ring-4 ring-surface">
                {i + 1}
              </span>
            </motion.div>

            <motion.div
              className="md:mt-4"
              initial={{ y: 18, opacity: 0 }}
              animate={show ? { y: 0, opacity: 1 } : undefined}
              transition={timing(0.4 + i * 0.55)}
            >
              <h3 className="font-display text-xl font-semibold text-ink-900">{step.title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-500">{step.desc}</p>
            </motion.div>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default HowItWorks;
