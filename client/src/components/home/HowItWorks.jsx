import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck, Check, HeartHandshake, PawPrint, QrCode, Stethoscope } from 'lucide-react';
import { cn } from '../../utils/cn';

const STEPS = [
  {
    key: 'passport',
    icon: PawPrint,
    title: 'Set up a pet passport',
    desc: 'Add vaccinations, allergies and daily routines once. Reminders and the emergency summary use them from then on.',
  },
  {
    key: 'book',
    icon: Stethoscope,
    title: 'Book a vet or report an animal',
    desc: 'Pick a free clinic slot, or drop a pin for a stray. A rescuer, vet or shelter can take the case.',
  },
  {
    key: 'track',
    icon: HeartHandshake,
    title: 'Follow the recovery',
    desc: 'Every status change is logged on a timeline. Sponsor treatment, then watch the pet move toward adoption.',
  },
];

const PassportPreview = () => (
  <div className="space-y-4">
    <div className="flex items-center gap-4">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-3xl">🐕</div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl font-semibold text-ink-900">Milo</p>
        <p className="text-xs text-ink-500">Golden Retriever · 2 yrs · 24 kg</p>
      </div>
      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-line bg-surface-2 text-ink-700">
        <QrCode className="h-8 w-8" />
      </div>
    </div>
    <div className="space-y-2.5">
      {[
        ['Rabies booster', 'Due in 12 days', 'upcoming'],
        ['Deworming', 'Done last month', 'done'],
        ['Allergies', 'Chicken', 'note'],
      ].map(([a, b, kind]) => (
        <div key={a} className="flex items-center justify-between rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5">
          <span className="text-sm font-bold text-ink-900">{a}</span>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
              kind === 'done' && 'bg-success/15 text-success',
              kind === 'upcoming' && 'bg-accent-500/20 text-accent-300',
              kind === 'note' && 'bg-white/10 text-ink-700'
            )}
          >
            {b}
          </span>
        </div>
      ))}
    </div>
  </div>
);

const SLOTS = ['10:00', '10:30', '11:00', '12:30', '15:00', '16:30'];
const BookPreview = () => {
  const [slot, setSlot] = useState('11:00');
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/20 text-brand-200">
          <CalendarCheck className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-bold text-ink-900">Pets &amp; Paws Vet Clinic</p>
          <p className="text-xs text-ink-500">F-7 Markaz · Open now</p>
        </div>
      </div>
      <p className="text-xs font-bold text-ink-500">Pick a free slot (try one)</p>
      <div className="grid grid-cols-3 gap-2">
        {SLOTS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSlot(s)}
            className={cn(
              'rounded-xl border px-3 py-2.5 text-sm font-bold transition',
              slot === s
                ? 'border-brand-300 bg-brand-500 text-white shadow-glow-brand'
                : 'border-line bg-surface-2/60 text-ink-700 hover:border-brand-300'
            )}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-brand-500/15 px-3.5 py-2.5 text-xs font-bold text-brand-200">
        <Check className="h-4 w-4" />
        Slot {slot} is held for you. Booked slots are never double-booked.
      </div>
    </div>
  );
};

const TRACK = ['Reported', 'Rescuer assigned', 'At clinic', 'Recovering', 'Adoptable'];
const TrackPreview = () => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % (TRACK.length + 1)), 1400);
    return () => clearInterval(t);
  }, []);
  const shown = Math.min(step, TRACK.length - 1);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-lg font-semibold text-ink-900">Injured cat, F-7</p>
        <span className="rounded-full bg-warmth-500/20 px-2.5 py-0.5 text-[11px] font-bold text-warmth-300">{TRACK[shown]}</span>
      </div>
      <ol className="space-y-3">
        {TRACK.map((label, i) => {
          const done = i <= shown;
          return (
            <li key={label} className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-extrabold transition-colors duration-300',
                  done ? 'border-brand-300 bg-brand-500 text-white' : 'border-line text-ink-300'
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn('text-sm font-bold transition-colors', done ? 'text-ink-900' : 'text-ink-300')}>{label}</span>
            </li>
          );
        })}
      </ol>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-300 to-accent-500 transition-all duration-700"
          style={{ width: `${((shown + 1) / TRACK.length) * 100}%` }}
        />
      </div>
    </div>
  );
};

const PREVIEWS = { passport: PassportPreview, book: BookPreview, track: TrackPreview };

const HowItWorks = () => {
  const [active, setActive] = useState(0);
  const Preview = PREVIEWS[STEPS[active].key];

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-5">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const on = i === active;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={on}
              className={cn(
                'flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition-all duration-300',
                on
                  ? 'border-brand-300/60 bg-surface shadow-soft-md'
                  : 'border-transparent hover:bg-surface/60'
              )}
            >
              <span
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors',
                  on ? 'bg-brand-500 text-white' : 'bg-surface-2 text-ink-500'
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-display text-lg font-semibold text-ink-900">{s.title}</span>
                <span
                  className={cn(
                    'mt-1 block text-sm leading-relaxed text-ink-500 transition-all duration-300',
                    on ? 'max-h-24 opacity-100' : 'max-h-0 overflow-hidden opacity-0'
                  )}
                >
                  {s.desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="theme-pine relative overflow-hidden rounded-3xl border border-white/10 bg-[#0A261F] p-6 shadow-soft-lg sm:p-8 lg:col-span-7">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-400/25 blur-3xl" />
        <p className="relative mb-4 text-[11px] font-bold text-ink-500">Preview of the app</p>
        <AnimatePresence mode="wait">
          <motion.div
            key={STEPS[active].key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="relative"
          >
            <Preview />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default HowItWorks;
