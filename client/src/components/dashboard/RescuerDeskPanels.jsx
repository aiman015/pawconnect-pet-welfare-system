// Rescuer / volunteer dashboard panels (Option A: photo cards + animation).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, animate, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Brush,
  CalendarDays,
  CalendarCheck,
  ChevronDown,
  Heart,
  MapPin,
  Megaphone,
  Shield,
  Sparkles,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { Button, Card, CardBody, CardHeader, EmptyState } from '../ui';
import SafeImage from '../common/SafeImage';
import { RESCUE_STATUS_STEPS } from '../rescue/rescueConstants';
import { IMAGES } from '../../constants/images';
import { formatDate } from '../../utils/formatters';
import { reportedText, rescuePhoto } from '../rescue/rescueMapShared';

// Photo that fills its box (used on every card).
// (The extra div keeps it out of the layout: SafeImage's own wrapper is
// "relative", which would win over "absolute" and let tall photos stretch the card.)
const FillPhoto = ({ photo, alt, zoom = 'group-hover:scale-110' }) => (
  <div className="absolute inset-0">
    <SafeImage
      src={photo.src}
      alt={alt}
      wrapperClassName="h-full w-full"
      className={`h-full w-full object-cover transition-transform duration-500 ${zoom}`}
      style={{ objectPosition: photo.position }}
    />
  </div>
);

const label = (s = '') => String(s).replace(/-/g, ' ');

// Small white tag that sits on top of a photo (readable in light and dark mode).
const PhotoTag = ({ children, danger = false, pulse = false }) => (
  <span
    className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide shadow-sm ${
      danger ? 'bg-[#b23a2e] text-white' : 'bg-white/95 text-[#16302a]'
    }`}
  >
    {pulse && (
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
    )}
    {children}
  </span>
);

// Number that counts up from 0 when the dashboard opens.
// Counts up to a number. Also handles text like "Rs. 33,000", "75%" or "12h":
// the number part animates and the "Rs. " / "%" / "h" stays around it.
const splitCount = (value) => {
  if (typeof value === 'number') return { prefix: '', target: value, suffix: '', plain: null };
  const m = String(value ?? '').match(/^(Rs\.\s*)?([\d,]+(?:\.\d+)?)(%|h)?$/i);
  if (!m) return { prefix: '', target: 0, suffix: '', plain: String(value ?? '') };
  return { prefix: m[1] || '', target: Number(m[2].replace(/,/g, '')), suffix: m[3] || '', plain: null };
};

const CountUp = ({ value }) => {
  const reduce = useReducedMotion();
  const { prefix, target, suffix, plain } = splitCount(value);
  const [shown, setShown] = useState(reduce ? target : 0);
  useEffect(() => {
    if (plain !== null) return undefined;
    if (reduce) {
      setShown(target);
      return undefined;
    }
    const controls = animate(0, target, {
      duration: 0.9,
      ease: 'easeOut',
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [target, reduce, plain]);
  if (plain !== null) return <>{plain}</>;
  return (
    <>
      {prefix}
      {shown.toLocaleString('en-PK')}
      {suffix}
    </>
  );
};

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay: i * 0.08, ease: 'easeOut' },
});

/* ---------------- Stat tile with photo ---------------- */
export const RescueStatTile = ({ stat, index = 0 }) => (
  <motion.div
    {...rise(index)}
    whileHover={{ y: -4 }}
    className="group relative flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-4 shadow-sm transition-shadow hover:shadow-soft-lg sm:p-5"
  >
    <div className="min-w-0">
      <p className="pr-12 text-[10px] font-extrabold uppercase leading-tight tracking-wider text-ink-500 sm:pr-0 sm:text-[11px]">
        {stat.label}
      </p>
      <p
        className={`mt-1 whitespace-nowrap font-display font-bold text-ink-900 ${
          String(stat.value).length > 6 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
        }`}
      >
        <CountUp value={stat.value} />
      </p>
      <p className="mt-1 line-clamp-2 text-[11px] text-ink-500 sm:truncate sm:text-xs">{stat.note}</p>
    </div>
    {stat.image && (
      // Small corner photo on phones, full square photo from tablet size up.
      <div className="absolute right-3 top-3 h-10 w-10 overflow-hidden rounded-xl sm:relative sm:right-auto sm:top-auto sm:h-[72px] sm:w-[72px] sm:shrink-0 sm:rounded-2xl">
        <FillPhoto photo={{ src: stat.image, position: '50% 50%' }} alt="" />
      </div>
    )}
  </motion.div>
);

/* ---------------- Move a case forward ---------------- */
// Main button = the usual next step. The arrow opens every later step, so a
// rescuer can jump ahead (e.g. straight to Resolved when an animal is released
// or returned to its owner). Steps only go forward, so a jump asks to confirm.
const StatusActions = ({ rescue, busy, onAdvance }) => {
  const [open, setOpen] = useState(false);
  const [confirmKey, setConfirmKey] = useState('');
  const boxRef = useRef(null);
  const idx = RESCUE_STATUS_STEPS.findIndex((s) => s.key === rescue.status);
  const next = RESCUE_STATUS_STEPS[idx + 1];
  const later = RESCUE_STATUS_STEPS.slice(idx + 2);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
        setConfirmKey('');
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  if (!next) {
    return (
      <Link to={`/rescue/${rescue._id}`} className="block text-center text-xs font-bold text-brand-600 hover:underline">
        Open timeline
      </Link>
    );
  }

  const confirmStep = later.find((s) => s.key === confirmKey);

  return (
    <div ref={boxRef} className="relative">
      <div className="flex gap-1.5">
        <Button
          size="xs"
          className="min-w-0 flex-1 overflow-hidden"
          title={`Move to ${next.label}`}
          loading={busy}
          onClick={() => onAdvance?.(rescue)}
        >
          <span className="min-w-0 truncate">Next: {next.label}</span>
        </Button>
        {later.length > 0 && (
          <Button
            size="xs"
            variant="outline"
            aria-label="Skip to a later step"
            aria-expanded={open}
            disabled={busy}
            onClick={() => {
              setOpen((v) => !v);
              setConfirmKey('');
            }}
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </Button>
        )}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full left-0 right-0 z-20 mb-2 rounded-xl border border-line bg-surface p-2 shadow-soft-lg"
          >
            {confirmStep ? (
              <div className="p-1.5">
                <p className="text-xs font-bold text-ink-900">Skip to {confirmStep.label}?</p>
                <p className="mt-0.5 text-[11px] text-ink-500">Steps can&apos;t be moved back later.</p>
                <div className="mt-2 flex gap-1.5">
                  <Button
                    size="xs"
                    className="flex-1"
                    onClick={() => {
                      setOpen(false);
                      setConfirmKey('');
                      onAdvance?.(rescue, confirmStep.key);
                    }}
                  >
                    Yes, move
                  </Button>
                  <Button size="xs" variant="outline" className="flex-1" onClick={() => setConfirmKey('')}>
                    Back
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <p className="px-2 pb-1 pt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink-500">
                  Skip to
                </p>
                {later.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setConfirmKey(s.key)}
                    className="block w-full rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-ink-900 hover:bg-surface-2"
                  >
                    {s.label}
                  </button>
                ))}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ---------------- Cases I'm helping with ---------------- */
export const HelpingCasesPanel = ({ cases = [], busyId = '', onAdvance }) => (
  <Card className="flex min-w-0 flex-col lg:col-span-6">
    <CardHeader>
      <h2 className="font-display text-xl font-bold">Cases I&apos;m Helping With</h2>
      <Link to="/rescue?view=map"><Button size="xs" variant="outline">Map View</Button></Link>
    </CardHeader>
    <CardBody className="flex flex-1 flex-col">
      {cases.length === 0 ? (
        <EmptyState
          illustration="rescues"
          title="You haven't offered help on any case yet"
          description="Claim an unclaimed report and it will show up here."
        />
      ) : (
        <div className="grid grid-cols-1 min-w-0 flex-1 auto-rows-fr gap-4 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {cases.map((rc, i) => {
              const idx = RESCUE_STATUS_STEPS.findIndex((s) => s.key === rc.status);
              const progress = Math.max(0, idx) / (RESCUE_STATUS_STEPS.length - 1);
              return (
                <motion.div
                  key={rc._id}
                  layout
                  {...rise(i)}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -4 }}
                  className="group flex min-w-0 flex-col rounded-2xl border border-line bg-surface shadow-sm transition-shadow hover:shadow-soft-lg"
                >
                  <Link to={`/rescue/${rc._id}`} className="relative block min-h-40 flex-1 overflow-hidden rounded-t-2xl">
                    <FillPhoto photo={rescuePhoto(rc)} alt={`${rc.animalType} rescue`} />
                    <PhotoTag>{label(rc.status)}</PhotoTag>
                    {/* progress from reported to resolved */}
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/30">
                      <motion.div
                        className="h-full bg-brand-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress * 100}%` }}
                        transition={{ duration: 0.8, delay: 0.3 + i * 0.08 }}
                      />
                    </div>
                  </Link>
                  <div className="flex min-w-0 flex-col p-4">
                    <p className="font-display text-base font-bold capitalize text-ink-900">
                      {rc.animalType} · {label(rc.condition)}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-500">
                      <MapPin className="mr-1 inline h-3 w-3" />
                      {rc.location?.address || rc.location?.city}
                    </p>
                    <div className="pt-3">
                      <StatusActions rescue={rc} busy={busyId === rc._id} onAdvance={onAdvance} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </CardBody>
  </Card>
);

/* ---------------- Open unclaimed reports ---------------- */
const CLAIM_STEPS = [
  ['Claim it', "It moves to Cases I'm Helping With, and the reporter knows help is coming."],
  ['Update the timeline', 'Add notes or photos when you reach the animal or transport it.'],
  ['Vet care to resolved', 'Move it to At vet clinic, then Recovering, then Resolved or Ready for adoption.'],
];

export const UnclaimedReportsPanel = ({ reports = [], busyId = '', onClaim, city = '', scope = 'city' }) => (
  <Card className="flex min-w-0 flex-col lg:col-span-6">
    <CardHeader>
      <h2 className="font-display text-xl font-bold">Open Unclaimed Reports</h2>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-50 px-2.5 py-1 text-xs font-bold text-danger-700">
        <span className="h-1.5 w-1.5 rounded-full bg-danger-700" />
        {reports.length} open
      </span>
    </CardHeader>
    <CardBody className="flex min-w-0 flex-1 flex-col gap-3">
      {city && (
        <p className="-mt-1 text-xs text-ink-500">
          {scope === 'city'
            ? `Reports in ${city}, most urgent first.`
            : `Nothing open in ${city} right now, so these are from other cities.`}
        </p>
      )}
      {reports.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface-2/40 p-6 text-center">
          <p className="text-sm font-bold text-ink-900">No unclaimed reports</p>
          <p className="mt-1 text-xs text-ink-500">
            Every open case has a rescuer. New reports will show up here.
          </p>
        </div>
      )}
      <AnimatePresence initial={false}>
        {reports.slice(0, 4).map((rc, i) => {
          const critical = rc.urgency === 'critical';
          return (
            <motion.div
              key={rc._id}
              layout
              {...rise(i)}
              exit={{ opacity: 0, x: 60, transition: { duration: 0.3 } }}
              className="group flex min-w-0 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-shadow hover:shadow-soft-lg"
            >
              <Link to={`/rescue/${rc._id}`} className="relative block min-h-[124px] w-28 shrink-0 overflow-hidden sm:w-40">
                <FillPhoto photo={rescuePhoto(rc)} alt={`${rc.animalType} report`} />
                <PhotoTag danger={critical} pulse={critical}>{rc.urgency}</PhotoTag>
              </Link>
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-4">
                <p className="truncate font-bold capitalize text-ink-900">
                  {rc.animalType} · {label(rc.condition)}
                </p>
                <p className="truncate text-xs text-ink-500">
                  <MapPin className="mr-1 inline h-3 w-3" />
                  {rc.location?.city}
                  {rc.createdAt ? ` · ${reportedText(rc.createdAt)}` : ''}
                </p>
                <p className="line-clamp-1 text-xs text-ink-500">{rc.description}</p>
                <div className="pt-1.5">
                  <Button
                    size="xs"
                    className="whitespace-nowrap"
                    loading={busyId === rc._id}
                    onClick={() => onClaim?.(rc._id)}
                  >
                    Claim case
                  </Button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {reports.length > 0 && reports.length < 3 && (
        <motion.div
          {...rise(reports.length)}
          className="rounded-2xl border border-line bg-surface-2/40 p-4"
        >
          <p className="mb-3 text-xs font-extrabold uppercase tracking-wide text-ink-500">
            After you claim a case
          </p>
          <ol className="space-y-3">
            {CLAIM_STEPS.map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-bold text-ink-900">{title}</p>
                  <p className="text-xs text-ink-500">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </motion.div>
      )}
      {reports.length > 0 && (
        <Link
          to="/rescue?view=map"
          className="mt-auto inline-flex items-center justify-center gap-1 pt-2 text-xs font-bold text-brand-600 hover:underline"
        >
          See all cases on the rescue map <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </CardBody>
  </Card>
);

/* ---------------- Volunteer shifts with photo ---------------- */
const SHIFT_KINDS = [
  [UtensilsCrossed, 'Feeding strays', 'Food & water rounds'],
  [Brush, 'Shelter cleaning', 'Kennels & bowls'],
  [Truck, 'Transport', 'Rides to the vet'],
  [Megaphone, 'Adoption drives', 'Meet new families'],
];

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));

export const VolunteerShiftsPanel = ({ opportunities = [], mySignups = [] }) => {
  // Shifts this person already joined (today or later), soonest first.
  const mine = (mySignups || [])
    .filter((o) => o?.date && new Date(o.date) >= startOfToday())
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const mineIds = new Set(mine.map((o) => String(o._id)));
  const open = opportunities.filter((o) => !mineIds.has(String(o._id)));
  return (
  <motion.div {...rise(0)} className="lg:col-span-7">
    <Card className="flex h-full flex-col gap-5 sm:flex-row">
      <div className="group relative h-48 shrink-0 overflow-hidden rounded-2xl sm:h-auto sm:min-h-56 sm:w-56">
        <FillPhoto
          photo={{ src: IMAGES.SHELTER_VOLUNTEER, position: '50% 60%' }}
          alt="Volunteer caring for shelter dogs"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Open Volunteer Opportunities</h2>
          <Link to="/volunteer"><Button size="xs" variant="outline">All Shifts</Button></Link>
        </div>
        {mine.length > 0 && (
          <div className="mb-3 space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-700">
              Your upcoming shifts
            </p>
            {mine.slice(0, 2).map((opp, i) => (
              <motion.div key={opp._id} {...rise(i)}>
                <Link
                  to="/volunteer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-brand-300 bg-brand-50 p-3 transition hover:shadow-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CalendarCheck className="h-4 w-4 shrink-0 text-brand-700" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink-900">{opp.title}</p>
                      <p className="text-xs text-ink-500">
                        {formatDate(opp.date)} · {opp.location?.city}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-bold text-white">
                    Signed up
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
        {open.length === 0 && mine.length > 0 ? (
          <div className="flex flex-1 flex-col">
            <p className="text-sm text-ink-500">No other open shifts right now.</p>
            <Link to="/volunteer" className="mt-auto pt-4">
              <Button size="sm" variant="outline" leftIcon={<CalendarDays className="h-4 w-4" />}>
                Browse volunteer tasks
              </Button>
            </Link>
          </div>
        ) : open.length === 0 ? (
          <div className="flex flex-1 flex-col">
            <p className="text-sm text-ink-500">
              No upcoming shifts right now. Shelters post new shifts every week.
            </p>
            <p className="mb-2.5 mt-4 text-[11px] font-extrabold uppercase tracking-wider text-ink-500">
              Kinds of shifts you can join
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {SHIFT_KINDS.map(([Icon, title, text], i) => (
                <motion.div
                  key={title}
                  {...rise(i + 1)}
                  whileHover={{ y: -3 }}
                  className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2/40 p-2.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink-900">{title}</p>
                    <p className="truncate text-[11px] text-ink-500">{text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
            <Link to="/volunteer" className="mt-auto pt-4">
              <Button size="sm" leftIcon={<CalendarDays className="h-4 w-4" />}>
                Browse volunteer tasks
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {open.slice(0, mine.length ? 2 : 3).map((opp, i) => (
              <motion.div key={opp._id} {...rise(i + 1)}>
                <Link
                  to="/volunteer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/40 p-3 transition hover:border-brand-300"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-900">{opp.title}</p>
                    <p className="text-xs text-ink-500">
                      {formatDate(opp.date)} · {opp.location?.city}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold capitalize text-brand-700">
                    {label(opp.type)}
                  </span>
                </Link>
              </motion.div>
            ))}
            <Link to="/volunteer" className="block pt-1">
              <Button size="sm" variant="outline" leftIcon={<CalendarDays className="h-4 w-4" />}>
                See all shifts
              </Button>
            </Link>
          </div>
        )}
      </div>
    </Card>
  </motion.div>
  );
};

/* ---------------- Badges as medals ---------------- */
const BADGE_ICONS = { sparkles: Sparkles, shield: Shield, heart: Heart, truck: Truck, megaphone: Megaphone, award: Award };

export const BadgeMedalsPanel = ({ history = {} }) => {
  const earned = (history.badges || []).map((b) => (typeof b === 'string' ? b : b.title || b.name));
  const catalog = history.badgeCatalog?.length
    ? history.badgeCatalog
    : earned.map((name) => ({ name, description: '', iconKey: 'award' }));
  const next = catalog.find((b) => !earned.includes(b.name));
  return (
    <motion.div {...rise(1)} className="lg:col-span-5">
      <Card className="flex h-full flex-col">
        <CardHeader>
          <h2 className="font-display text-xl font-bold">My Impact Badges</h2>
          <span className="text-xs font-bold text-ink-500">
            {earned.length} of {catalog.length}
          </span>
        </CardHeader>
        <CardBody className="flex flex-1 flex-col">
          {catalog.length > 0 && (
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-surface-2">
              <motion.div
                className="h-full rounded-full bg-brand-500"
                initial={{ width: 0 }}
                animate={{ width: `${(earned.length / catalog.length) * 100}%` }}
                transition={{ duration: 0.9, delay: 0.3 }}
              />
            </div>
          )}
          {catalog.length === 0 ? (
            <p className="text-xs text-ink-500">Complete shifts to unlock community badges.</p>
          ) : (
            <div className="grid flex-1 grid-cols-3 content-center gap-x-2 gap-y-6">
              {catalog.map((b, i) => {
                const has = earned.includes(b.name);
                const Icon = BADGE_ICONS[b.iconKey] || Award;
                return (
                  <motion.div
                    key={b.name}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.2 + i * 0.07 }}
                    whileHover={{ scale: 1.08, rotate: has ? -4 : 0 }}
                    title={b.description}
                    className="flex flex-col items-center text-center"
                  >
                    <span
                      className={`flex h-[72px] w-[72px] items-center justify-center rounded-full ${
                        has
                          ? 'bg-brand-500 text-white shadow-md ring-4 ring-brand-100'
                          : 'border-2 border-dashed border-line bg-surface-2 text-ink-400'
                      }`}
                    >
                      <Icon className="h-8 w-8" />
                    </span>
                    <span className={`mt-2 text-xs font-bold leading-tight ${has ? 'text-ink-900' : 'text-ink-500'}`}>
                      {b.name}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
          {next && (
            <p className="mt-4 rounded-xl bg-surface-2/60 px-3 py-2.5 text-xs text-ink-500">
              Next: <span className="font-bold text-brand-600">{next.name}</span>
              {next.description ? ` — ${next.description}` : ''}
            </p>
          )}
        </CardBody>
      </Card>
    </motion.div>
  );
};
