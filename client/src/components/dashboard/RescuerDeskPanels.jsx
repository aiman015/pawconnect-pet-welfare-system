// Rescuer / volunteer dashboard panels (Option A: photo cards + animation).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, animate, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Brush,
  CalendarDays,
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
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import { resolveMediaUrl } from '../../utils/media';

// Stock photo per animal when the reporter didn't upload one,
// with the spot to keep in view so the animal isn't cropped off.
const SPECIES_PHOTO = {
  dog: [IMAGES.STRAY, '22% 50%'],
  puppy: [IMAGES.STRAY, '22% 50%'],
  cat: [IMAGES.CAT_RAGDOLL, '50% 60%'],
  kitten: [IMAGES.CAT_RAGDOLL, '50% 60%'],
  rabbit: [IMAGES.RABBIT, '50% 50%'],
  bird: [IMAGES.BIRD, '50% 40%'],
  parrot: [IMAGES.BIRD, '50% 40%'],
  turtle: [IMAGES.TURTLE, '50% 50%'],
  tortoise: [IMAGES.TURTLE, '50% 50%'],
  hamster: [IMAGES.HAMSTER, '50% 50%'],
  fish: [IMAGES.FISH, '50% 50%'],
};

// { src, position } for a rescue case: the reporter's photo, else a stock one.
export const rescuePhoto = (rc) => {
  const uploaded = resolveMediaUrl(rc?.photos?.[0]);
  if (uploaded) return { src: uploaded, position: '50% 50%' };
  const [src, position] =
    SPECIES_PHOTO[String(rc?.animalType || '').toLowerCase()] || [IMAGES.RESCUE, '50% 45%'];
  return { src, position };
};

// Photo that fills its box (used on every card).
const FillPhoto = ({ photo, alt, zoom = 'group-hover:scale-110' }) => (
  <SafeImage
    src={photo.src}
    alt={alt}
    wrapperClassName="absolute inset-0 h-full w-full"
    className={`h-full w-full object-cover transition-transform duration-500 ${zoom}`}
    style={{ objectPosition: photo.position }}
  />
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
const CountUp = ({ value }) => {
  const reduce = useReducedMotion();
  const target = Number(value) || 0;
  const [shown, setShown] = useState(reduce ? target : 0);
  useEffect(() => {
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
  }, [target, reduce]);
  return <>{shown}</>;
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
    className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-soft-lg"
  >
    <div className="min-w-0">
      <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">{stat.label}</p>
      <p className="mt-1 font-display text-4xl font-bold text-ink-900">
        <CountUp value={stat.value} />
      </p>
      <p className="mt-1 truncate text-xs text-ink-500">{stat.note}</p>
    </div>
    {stat.image && (
      <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl">
        <FillPhoto photo={{ src: stat.image, position: '50% 50%' }} alt="" />
      </div>
    )}
  </motion.div>
);

/* ---------------- Cases I'm helping with ---------------- */
export const HelpingCasesPanel = ({ cases = [], busyId = '', onAdvance }) => (
  <Card className="flex flex-col lg:col-span-6">
    <CardHeader>
      <h2 className="font-display text-xl font-bold">Cases I&apos;m Helping With</h2>
      <Link to="/rescue"><Button size="xs" variant="outline">Map View</Button></Link>
    </CardHeader>
    <CardBody className="flex flex-1 flex-col">
      {cases.length === 0 ? (
        <EmptyState
          illustration="rescues"
          title="You haven't offered help on any case yet"
          description="Claim an unclaimed report and it will show up here."
        />
      ) : (
        <div className="grid flex-1 auto-rows-fr gap-4 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {cases.map((rc, i) => {
              const idx = RESCUE_STATUS_STEPS.findIndex((s) => s.key === rc.status);
              const next = RESCUE_STATUS_STEPS[idx + 1];
              const progress = Math.max(0, idx) / (RESCUE_STATUS_STEPS.length - 1);
              return (
                <motion.div
                  key={rc._id}
                  layout
                  {...rise(i)}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -4 }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-shadow hover:shadow-soft-lg"
                >
                  <Link to={`/rescue/${rc._id}`} className="relative block min-h-40 flex-1 overflow-hidden">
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
                  <div className="flex flex-col p-4">
                    <p className="font-display text-base font-bold capitalize text-ink-900">
                      {rc.animalType} · {label(rc.condition)}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-500">
                      <MapPin className="mr-1 inline h-3 w-3" />
                      {rc.location?.address || rc.location?.city}
                    </p>
                    <div className="pt-3">
                      {next ? (
                        <Button
                          size="xs"
                          className="w-full"
                          loading={busyId === rc._id}
                          onClick={() => onAdvance?.(rc)}
                        >
                          Move to {next.label}
                        </Button>
                      ) : (
                        <Link
                          to={`/rescue/${rc._id}`}
                          className="block text-center text-xs font-bold text-brand-600 hover:underline"
                        >
                          Open timeline
                        </Link>
                      )}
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

export const UnclaimedReportsPanel = ({ reports = [], busyId = '', onClaim }) => (
  <Card className="flex flex-col lg:col-span-6">
    <CardHeader>
      <h2 className="font-display text-xl font-bold">Open Unclaimed Reports</h2>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-50 px-2.5 py-1 text-xs font-bold text-danger-700">
        <span className="h-1.5 w-1.5 rounded-full bg-danger-700" />
        {reports.length} open
      </span>
    </CardHeader>
    <CardBody className="flex flex-1 flex-col gap-3">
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
              className="group flex overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-shadow hover:shadow-soft-lg"
            >
              <Link to={`/rescue/${rc._id}`} className="relative block min-h-[124px] w-36 shrink-0 overflow-hidden sm:w-40">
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
                  {rc.createdAt ? ` · reported ${formatRelativeTime(rc.createdAt).toLowerCase()}` : ''}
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
          to="/rescue"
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

export const VolunteerShiftsPanel = ({ opportunities = [] }) => (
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
        {opportunities.length === 0 ? (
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
            {opportunities.slice(0, 3).map((opp, i) => (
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
          </div>
        )}
      </div>
    </Card>
  </motion.div>
);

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
