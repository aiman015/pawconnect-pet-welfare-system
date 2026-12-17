// Veterinary Clinic dashboard panels: an interactive visit schedule and a
// searchable clinic list, in the same photo + animation style as the Rescue Desk.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Clock, MapPin, Search, Stethoscope, X } from 'lucide-react';
import { Button, Card, CardBody, CardHeader, EmptyState, Modal } from '../ui';
import SafeImage from '../common/SafeImage';
import ClinicPhoto from '../vets/ClinicPhoto';
import { rescuePhoto } from '../rescue/rescueMapShared';
import { resolveMediaUrl } from '../../utils/media';

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay: i * 0.05, ease: 'easeOut' },
});

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));
const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// The visit's start as a real date + time (the date is stored without the time).
const visitStart = (a) => {
  const d = new Date(a.date);
  const [h, m] = String(a.time || '00:00').split(':').map(Number);
  d.setHours(Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
};

const petNameOf = (a) => a.petName || a.pet?.name || a.adoptablePet?.name || 'Pet';
const petPhotoOf = (a) => {
  const own = resolveMediaUrl(a.pet?.photo || a.adoptablePet?.photos?.[0]);
  if (own) return { src: own, position: '50% 50%' };
  return rescuePhoto({ animalType: a.pet?.species || a.adoptablePet?.species || '' });
};

/* ---------------- Visits & requests ---------------- */
export const VetSchedulePanel = ({ appointments = [], busyId = '', onUpdate }) => {
  const [confirmId, setConfirmId] = useState('');
  const groups = useMemo(() => {
    const now = new Date();
    const today = startOfToday();
    const byTime = (a, b) => visitStart(a) - visitStart(b);
    const pending = appointments.filter((a) => a.status === 'pending').sort(byTime);
    const confirmed = appointments.filter((a) => a.status === 'confirmed');
    return [
      { key: 'answer', label: 'Needs answer', items: pending },
      { key: 'today', label: 'Today', items: confirmed.filter((a) => sameDay(new Date(a.date), now)).sort(byTime) },
      { key: 'upcoming', label: 'Upcoming', items: confirmed.filter((a) => new Date(a.date) > now && !sameDay(new Date(a.date), now)).sort(byTime) },
      // Confirmed visits from earlier days that were never closed.
      { key: 'close', label: 'To close', items: confirmed.filter((a) => new Date(a.date) < today).sort(byTime) },
    ];
  }, [appointments]);

  const firstWithItems = groups.find((g) => g.items.length)?.key || 'answer';
  const [tab, setTab] = useState(null);
  const active = groups.find((g) => g.key === (tab || firstWithItems)) || groups[0];

  return (
    <Card className="flex min-w-0 flex-col lg:col-span-7">
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Visits &amp; Requests</h2>
        <Link to="/vet-console"><Button size="xs" variant="outline">Full Console</Button></Link>
      </CardHeader>
      <CardBody className="flex flex-1 flex-col gap-3">
        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-surface-2/60 p-1">
          {groups.map((g) => {
            const on = g.key === active.key;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => setTab(g.key)}
                className={`relative rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  on ? 'text-white' : 'text-ink-700 hover:text-ink-900'
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="vet-tab-pill"
                    className="absolute inset-0 rounded-lg bg-brand-500"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">
                  {g.label}
                  <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${on ? 'bg-white/20' : 'bg-surface'}`}>
                    {g.items.length}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {active.items.length === 0 ? (
          <EmptyState
            illustration="tasks"
            title={
              active.key === 'answer'
                ? 'No requests waiting'
                : active.key === 'today'
                ? 'No visits today'
                : active.key === 'close'
                ? 'Nothing left to close'
                : 'No upcoming visits'
            }
            description="New booking requests appear here as soon as pet owners send them."
          />
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {active.items.slice(0, 6).map((a, i) => {
                const start = visitStart(a);
                const started = start <= new Date();
                const photo = petPhotoOf(a);
                const busy = busyId === a._id;
                return (
                  <motion.div
                    key={a._id}
                    layout
                    {...rise(i)}
                    exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
                    className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 shadow-sm transition-shadow hover:shadow-soft-lg sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-brand-50 py-1.5 text-brand-700">
                        <span className="text-[10px] font-extrabold uppercase">
                          {start.toLocaleDateString('en-GB', { month: 'short' })}
                        </span>
                        <span className="font-display text-xl font-bold leading-none">{start.getDate()}</span>
                        <span className="mt-0.5 text-[10px] font-bold">{a.time}</span>
                      </div>
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                        <SafeImage
                          src={photo.src}
                          alt=""
                          wrapperClassName="h-full w-full"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                          style={{ objectPosition: photo.position }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-ink-900">
                          {petNameOf(a)}
                          <span className="font-semibold text-ink-500"> · {a.user?.name || 'Pet parent'}</span>
                        </p>
                        <p className="truncate text-xs text-ink-500">{a.reason}</p>
                        <p className="truncate text-[11px] text-ink-500">
                          <Stethoscope className="mr-1 inline h-3 w-3" />
                          {a.clinic?.name} · {a.doctor || 'Any available doctor'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {a.status === 'pending' && (
                        <>
                          <Button size="xs" loading={busy} leftIcon={<Check className="h-3.5 w-3.5" />} onClick={() => onUpdate?.(a._id, 'confirmed')}>
                            Confirm
                          </Button>
                          <Button size="xs" variant="outline" disabled={busy} leftIcon={<X className="h-3.5 w-3.5" />} onClick={() => onUpdate?.(a._id, 'rejected')}>
                            Decline
                          </Button>
                        </>
                      )}
                      {a.status === 'confirmed' &&
                        (confirmId === a._id ? (
                          <>
                            <span className="text-[11px] font-bold text-ink-700">
                              {started ? 'Mark as no-show?' : 'Cancel visit?'}
                            </span>
                            <Button size="xs" variant="danger" loading={busy} onClick={() => { setConfirmId(''); onUpdate?.(a._id, 'cancelled'); }}>
                              Yes
                            </Button>
                            <Button size="xs" variant="outline" onClick={() => setConfirmId('')}>
                              No
                            </Button>
                          </>
                        ) : (
                          <>
                            {started ? (
                              <Button size="xs" loading={busy} leftIcon={<Check className="h-3.5 w-3.5" />} onClick={() => onUpdate?.(a._id, 'completed')}>
                                Completed
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">
                                <Clock className="h-3 w-3" /> Confirmed
                              </span>
                            )}
                            <Button size="xs" variant="ghost" className="text-danger" disabled={busy} onClick={() => setConfirmId(a._id)}>
                              {started ? 'No-show' : 'Cancel'}
                            </Button>
                          </>
                        ))}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {active.items.length > 6 && (
              <Link to="/vet-console" className="block text-center text-xs font-bold text-brand-600 hover:underline">
                {active.items.length - 6} more in the Full Console →
              </Link>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
};

/* ---------------- My clinics ---------------- */
const ClinicInitials = ({ clinic }) => (
  <div className="flex h-full w-full items-center justify-center bg-brand-500 text-sm font-extrabold text-white">
    {String(clinic.name || 'C')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase()}
  </div>
);

const hasHours = (c) => c.isEmergency || (c.timings || []).length > 0;
const matches = (c, q) =>
  `${c.name} ${c.area} ${c.city}`.toLowerCase().includes(q.trim().toLowerCase());

const ClinicRow = ({ clinic: c, index = 0, onOpen }) => (
  <motion.div {...rise(Math.min(index, 6))}>
    <Link
      to={`/vets/${c._id}`}
      onClick={onOpen}
      className="group flex items-center gap-3 rounded-xl border border-line bg-surface p-2.5 transition hover:border-brand-300 hover:shadow-sm"
    >
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
        <ClinicPhoto
          clinic={c}
          width={120}
          height={120}
          className="h-12 w-12 transition-transform duration-500 group-hover:scale-110"
          fallback={<ClinicInitials clinic={c} />}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink-900">{c.name}</p>
        <p className="truncate text-xs text-ink-500">
          <MapPin className="mr-0.5 inline h-3 w-3" />
          {[c.area, c.city].filter(Boolean).join(', ')}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
            c.isVerified ? 'bg-brand-500 text-white' : 'bg-surface-2 text-ink-500'
          }`}
        >
          {c.isVerified ? 'Verified' : 'Awaiting check'}
        </span>
        <span className={`text-[10px] font-bold ${c.isOpenNow ? 'text-brand-700' : 'text-ink-500'}`}>
          {c.isEmergency ? '24/7' : !hasHours(c) ? 'No hours set' : c.isOpenNow ? '● Open now' : 'Closed now'}
        </span>
      </div>
    </Link>
  </motion.div>
);

const SearchBox = ({ value, onChange, placeholder, autoFocus = false }) => (
  <label className="relative block">
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
    <input
      type="search"
      value={value}
      autoFocus={autoFocus}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-sm placeholder:text-ink-500 focus:border-brand-500 focus:outline-none"
    />
  </label>
);

const CLINIC_FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'open', label: 'Open now', test: (c) => c.isOpenNow || c.isEmergency },
  { key: 'nohours', label: 'No hours set', test: (c) => !hasHours(c) },
  { key: 'waiting', label: 'Awaiting check', test: (c) => !c.isVerified },
  { key: 'verified', label: 'Verified', test: (c) => c.isVerified },
];

// Pop-up with every clinic: search, quick filters and a scrolling grid.
const AllClinicsModal = ({ isOpen, onClose, clinics }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const test = CLINIC_FILTERS.find((f) => f.key === filter)?.test || (() => true);
  const list = clinics.filter((c) => test(c) && matches(c, query));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={`All ${clinics.length} clinics`}
      subtitle="Tap a clinic to see its public page."
      icon={Stethoscope}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-ink-500">
            Showing {list.length} of {clinics.length}
          </span>
          <Link to="/vet-console" onClick={onClose}>
            <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Edit clinics, hours &amp; doctors
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-3">
        <SearchBox value={query} onChange={setQuery} placeholder="Search by name, area or city…" autoFocus />
        <div className="flex flex-wrap gap-1.5">
          {CLINIC_FILTERS.map((f) => {
            const count = clinics.filter((c) => f.test(c)).length;
            const on = f.key === filter;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                  on
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-line bg-surface text-ink-700 hover:border-brand-300'
                }`}
              >
                {f.label} <span className={on ? 'text-white/80' : 'text-ink-500'}>{count}</span>
              </button>
            );
          })}
        </div>
        <div className="max-h-[55vh] overflow-y-auto pr-1">
          {list.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-500">No clinic matches this search.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {list.map((c, i) => (
                <ClinicRow key={c._id} clinic={c} index={i} onOpen={onClose} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export const VetClinicsPanel = ({ clinics = [] }) => {
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const noHours = clinics.filter((c) => !hasHours(c)).length;
  const openNow = clinics.filter((c) => c.isOpenNow).length;
  const filtered = clinics.filter((c) => matches(c, query));
  const shown = filtered.slice(0, 5);

  return (
    <Card className="flex min-w-0 flex-col lg:col-span-5">
      <CardHeader>
        <h2 className="font-display text-xl font-bold">My Clinics</h2>
        <span className="text-xs font-bold text-ink-500">{openNow} open now</span>
      </CardHeader>
      <CardBody className="flex flex-1 flex-col gap-2.5">
        {noHours > 0 && (
          <Link
            to="/vet-console"
            className="flex items-center justify-between gap-2 rounded-xl border border-accent-500/40 bg-accent-50 px-3 py-2 text-xs font-bold text-ink-900 transition hover:border-accent-500"
          >
            <span>
              {noHours} clinic{noHours === 1 ? ' has' : 's have'} no opening hours, so owners can&apos;t pick a time.
            </span>
            <span className="shrink-0 text-brand-700">Set hours →</span>
          </Link>
        )}
        {clinics.length > 5 && (
          <SearchBox value={query} onChange={setQuery} placeholder={`Search ${clinics.length} clinics…`} />
        )}
        {clinics.length === 0 ? (
          <Link to="/vet-console">
            <Button size="sm" className="w-full">Register your clinic</Button>
          </Link>
        ) : shown.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-500">No clinic matches “{query}”.</p>
        ) : (
          <div className="space-y-2">
            {shown.map((c, i) => (
              <ClinicRow key={c._id} clinic={c} index={i} />
            ))}
          </div>
        )}
        {filtered.length > 5 && (
          <Button
            size="sm"
            variant="outline"
            className="mt-1 w-full"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => setShowAll(true)}
          >
            {query ? `See all ${filtered.length} matches` : `View all ${clinics.length} clinics`}
          </Button>
        )}
        {clinics.length > 0 && (
          <Link
            to="/vet-console"
            className="mt-auto inline-flex items-center justify-center gap-1 pt-2 text-xs font-bold text-ink-500 hover:text-brand-600"
          >
            Edit clinics, hours &amp; doctors <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </CardBody>
      <AllClinicsModal
        isOpen={showAll}
        onClose={() => setShowAll(false)}
        clinics={clinics}
      />
    </Card>
  );
};
