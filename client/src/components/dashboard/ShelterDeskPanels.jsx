// Shelter / Rescue Org dashboard panels: adoption request queue, adoptable pets,
// campaigns with real amounts and volunteer shifts split into upcoming and past.
// Same photo + animation style as the Rescue Desk and Vet Desk.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Inbox,
  MapPin,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { Button, Card, CardBody, CardHeader, EmptyState } from '../ui';
import SafeImage from '../common/SafeImage';
import { IMAGES } from '../../constants/images';
import { formatCurrency, formatDate, isCampaignPastDeadline } from '../../utils/formatters';
import { resolveMediaUrl } from '../../utils/media';

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay: Math.min(i, 8) * 0.05, ease: 'easeOut' },
});

const SPECIES_PHOTO = {
  dog: IMAGES.PORTRAIT_DOG_GOLDEN,
  cat: IMAGES.CAT_WHITE,
  rabbit: IMAGES.RABBIT,
  bird: IMAGES.BIRD,
  hamster: IMAGES.HAMSTER,
  fish: IMAGES.FISH,
  turtle: IMAGES.TURTLE,
};
const petPhoto = (pet) =>
  resolveMediaUrl(pet?.photos?.[0]) || SPECIES_PHOTO[String(pet?.species || '').toLowerCase()] || IMAGES.DOG_CAT_FRIENDS;

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));

// A small pill tab bar with a sliding green background.
const PillTabs = ({ id, tabs, active, onChange }) => (
  <div className="flex flex-wrap gap-1.5 rounded-xl bg-surface-2/60 p-1">
    {tabs.map((t) => {
      const on = t.key === active;
      return (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={`relative rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
            on ? 'text-white' : 'text-ink-700 hover:text-ink-900'
          }`}
        >
          {on && (
            <motion.span
              layoutId={`${id}-pill`}
              className="absolute inset-0 rounded-lg bg-brand-500"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            />
          )}
          <span className="relative">
            {t.label}
            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${on ? 'bg-white/20' : 'bg-surface'}`}>
              {t.count}
            </span>
          </span>
        </button>
      );
    })}
  </div>
);

/* ---------------- Adoption requests ---------------- */
const STATUS_PILL = {
  pending: 'bg-accent-50 text-ink-900',
  approved: 'bg-brand-500 text-white',
  rejected: 'bg-surface-2 text-ink-500',
  withdrawn: 'bg-surface-2 text-ink-500',
};

export const ShelterRequestsPanel = ({ requests = [], busyId = '', onReview, onPost, className = '' }) => {
  const groups = useMemo(
    () => [
      { key: 'pending', label: 'Needs answer', items: requests.filter((r) => r.status === 'pending') },
      { key: 'approved', label: 'Approved', items: requests.filter((r) => r.status === 'approved') },
      {
        key: 'closed',
        label: 'Declined / withdrawn',
        items: requests.filter((r) => r.status === 'rejected' || r.status === 'withdrawn'),
      },
    ],
    [requests]
  );
  const [tab, setTab] = useState(null);
  const active = groups.find((g) => g.key === (tab || (groups[0].items.length ? 'pending' : 'approved'))) || groups[0];
  const [open, setOpen] = useState('');
  const [confirmDecline, setConfirmDecline] = useState('');
  const reviewed = requests
    .filter((r) => r.status !== 'pending')
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));

  return (
    <Card className={`flex min-w-0 flex-col ${className}`}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Adoption Requests</h2>
        {onPost && (
          <Button size="xs" className="whitespace-nowrap" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={onPost}>
            Post pet
          </Button>
        )}
      </CardHeader>
      <CardBody className="flex flex-1 flex-col gap-3">
        <PillTabs
          id="shelter-req"
          tabs={groups.map((g) => ({ key: g.key, label: g.label, count: g.items.length }))}
          active={active.key}
          onChange={setTab}
        />
        {active.items.length === 0 ? (
          <EmptyState
            illustration="adoptions"
            title={active.key === 'pending' ? 'No requests waiting' : 'Nothing here yet'}
            description="When someone applies for one of your pets, it shows up here."
          />
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false} mode="popLayout">
              {active.items.slice(0, 6).map((req, i) => {
                const info = req.applicantInfo || {};
                const isOpen = open === req._id;
                const busy = busyId === req._id;
                const score = Number(req.compatibilityScore) || 0;
                return (
                  <motion.div
                    key={req._id}
                    layout
                    {...rise(i)}
                    exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                    className={`group relative overflow-hidden rounded-2xl border bg-surface p-3.5 shadow-sm transition-shadow hover:shadow-soft-lg ${
                      req.status === 'pending' ? 'border-brand-300' : 'border-line'
                    }`}
                  >
                    {req.status === 'pending' && <span className="absolute inset-y-0 left-0 w-1 bg-brand-500" />}
                    <div className="flex gap-3">
                      <Link
                        to={req.pet?._id ? `/adoption/${req.pet._id}` : '/adoption'}
                        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl"
                      >
                        <SafeImage
                          src={petPhoto(req.pet)}
                          alt=""
                          wrapperClassName="h-full w-full"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-base font-bold text-ink-900">
                            {req.pet?.name || 'Pet'}
                          </p>
                          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-extrabold capitalize text-ink-700">
                            {req.type === 'foster' ? 'Foster' : 'Adopt'}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold capitalize ${STATUS_PILL[req.status] || STATUS_PILL.pending}`}>
                            {req.status}
                          </span>
                        </div>
                        <p className="truncate text-sm text-ink-700">
                          <span className="font-bold text-ink-900">{info.fullName || req.applicant?.name || 'Applicant'}</span>
                          {' · '}
                          {formatDate(req.createdAt)}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-2">
                            <motion.div
                              className="h-full rounded-full bg-brand-500"
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(100, score)}%` }}
                              transition={{ duration: 0.6 }}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-brand-700">{score}% match</span>
                        </div>
                      </div>
                    </div>

                    {req.message && (
                      <p className={`mt-2.5 text-xs text-ink-700 ${isOpen ? '' : 'line-clamp-2'}`}>{req.message}</p>
                    )}

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.dl
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 overflow-hidden rounded-xl bg-surface-2/50 p-3 text-xs sm:grid-cols-2"
                        >
                          <div><dt className="inline font-bold">Email: </dt><dd className="inline break-all">{info.email || req.applicant?.email || '—'}</dd></div>
                          <div><dt className="inline font-bold">Phone: </dt><dd className="inline">{info.phone || req.applicant?.phone || '—'}</dd></div>
                          <div><dt className="inline font-bold">City: </dt><dd className="inline">{info.city || req.applicant?.city || '—'}</dd></div>
                          <div><dt className="inline font-bold">Home: </dt><dd className="inline capitalize">{info.livingSituation || '—'}</dd></div>
                          <div><dt className="inline font-bold">Other pets: </dt><dd className="inline">{info.hasOtherPets ? 'Yes' : 'No'}</dd></div>
                          {info.experience && (
                            <div className="sm:col-span-2"><dt className="inline font-bold">Experience: </dt><dd className="inline">{info.experience}</dd></div>
                          )}
                          {req.reviewerNote && (
                            <div className="sm:col-span-2"><dt className="inline font-bold">Your note: </dt><dd className="inline">{req.reviewerNote}</dd></div>
                          )}
                        </motion.dl>
                      )}
                    </AnimatePresence>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {req.status === 'pending' &&
                        (confirmDecline === req._id ? (
                          <span className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-50 px-3 py-1.5">
                            <span className="text-xs font-bold text-ink-900">Decline this request?</span>
                            <Button size="xs" variant="danger" loading={busy} onClick={() => { setConfirmDecline(''); onReview?.(req._id, 'rejected'); }}>
                              Yes, decline
                            </Button>
                            <Button size="xs" variant="outline" onClick={() => setConfirmDecline('')}>
                              Keep
                            </Button>
                          </span>
                        ) : (
                          <>
                            <Button size="xs" loading={busy} leftIcon={<Check className="h-3.5 w-3.5" />} onClick={() => onReview?.(req._id, 'approved')}>
                              Approve
                            </Button>
                            <Button size="xs" variant="outline" disabled={busy} leftIcon={<X className="h-3.5 w-3.5" />} onClick={() => setConfirmDecline(req._id)}>
                              Decline
                            </Button>
                          </>
                        ))}
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? '' : req._id)}
                        className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-ink-500 hover:text-brand-600"
                      >
                        {isOpen ? 'Hide details' : 'Applicant details'}
                        {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {active.items.length > 6 && (
              <Link to="/adoption" className="block text-center text-xs font-bold text-brand-600 hover:underline">
                {active.items.length - 6} more on the Adoption page →
              </Link>
            )}
          </div>
        )}

        {/* Few requests waiting: fill the panel with recent decisions or quick tips */}
        {active.key === 'pending' && active.items.length <= 2 && (
          <div className="mt-auto space-y-2 pt-2">
            {reviewed.length > 0 ? (
              <>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">Recently reviewed</p>
                {reviewed.slice(0, 3).map((r, i) => (
                  <motion.div key={r._id} {...rise(i)}>
                    <Link
                      to={r.pet?._id ? `/adoption/${r.pet._id}` : '/adoption'}
                      className="flex items-center gap-3 rounded-xl bg-surface-2/50 p-2 transition hover:bg-surface-2"
                    >
                      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg">
                        <SafeImage src={petPhoto(r.pet)} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs text-ink-700">
                        <span className="font-bold text-ink-900">{r.pet?.name || 'Pet'}</span>
                        {' · '}
                        {(r.applicantInfo || {}).fullName || r.applicant?.name || 'Applicant'}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold capitalize ${STATUS_PILL[r.status] || ''}`}>
                        {r.status}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3">
                <Inbox className="h-5 w-5 shrink-0 text-brand-600" />
                <p className="text-xs text-ink-700">
                  Tip: pets with clear photos and a short story get more applications. Open a pet to edit its listing.
                </p>
              </div>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
};

/* ---------------- Campaigns ---------------- */
const daysLeftText = (deadline) => {
  if (!deadline) return '';
  const days = Math.ceil((new Date(deadline) - startOfToday()) / 86400000);
  if (days < 0) return 'Ended';
  if (days === 0) return 'Ends today';
  return `${days} day${days === 1 ? '' : 's'} left`;
};

export const ShelterCampaignsPanel = ({ campaigns = [], className = '' }) => {
  const raised = campaigns.reduce((s, c) => s + (Number(c.collectedAmount) || 0), 0);
  const target = campaigns.reduce((s, c) => s + (Number(c.targetAmount) || 0), 0);
  const list = [...campaigns].sort((a, b) => (a.status === 'active' ? -1 : 1) - (b.status === 'active' ? -1 : 1));

  return (
    <Card className={`flex min-w-0 flex-col ${className}`}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Campaigns</h2>
        <Link to="/donate"><Button size="xs" variant="outline">Manage</Button></Link>
      </CardHeader>
      <CardBody className="flex flex-1 flex-col gap-3">
        {campaigns.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-4 text-white">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/75">Raised so far</p>
            <p className="mt-0.5 font-display text-2xl font-bold text-white">{formatCurrency(raised)}</p>
            <p className="text-xs text-white/80">of {formatCurrency(target)} across {campaigns.length} campaign{campaigns.length === 1 ? '' : 's'}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25">
              <motion.div
                className="h-full rounded-full bg-white"
                initial={{ width: 0 }}
                animate={{ width: `${target ? Math.min(100, (raised / target) * 100) : 0}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </div>
        )}
        {campaigns.length === 0 ? (
          <EmptyState
            illustration="campaigns"
            title="No campaigns yet"
            description="Start a fundraiser for a treatment case or shelter supplies on the Donate page."
          />
        ) : (
          list.slice(0, 4).map((c, i) => {
            const pct = c.targetAmount ? Math.min(100, Math.round(((c.collectedAmount || 0) / c.targetAmount) * 100)) : 0;
            const photo = resolveMediaUrl(c.photo) || IMAGES.DONATION;
            const expired = c.status === 'active' && isCampaignPastDeadline(c);
            const left = c.status === 'active' && !expired ? daysLeftText(c.deadline) : '';
            const statusLabel = expired ? 'Deadline passed' : c.status;
            return (
              <motion.div key={c._id} {...rise(i)}>
                <Link
                  to={`/donate/${c._id}`}
                  className="group flex gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-brand-300 hover:shadow-sm"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                    <SafeImage src={photo} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-1 text-sm font-bold text-ink-900">{c.title}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold capitalize ${
                          c.status === 'active' && !expired ? 'bg-brand-50 text-brand-700' : 'bg-surface-2 text-ink-500'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-500">
                      <span className="font-bold text-ink-900">{formatCurrency(c.collectedAmount)}</span> of {formatCurrency(c.targetAmount)}
                      {left && ` · ${left}`}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                        <motion.div
                          className="h-full rounded-full bg-brand-500"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.7, delay: i * 0.05 }}
                        />
                      </div>
                      <span className="text-[11px] font-extrabold text-brand-700">{pct}%</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })
        )}
      </CardBody>
    </Card>
  );
};

/* ---------------- Adoptable pets ---------------- */
const PET_STATUS = {
  available: { label: 'Available', cls: 'bg-brand-500 text-white' },
  pending: { label: 'Request approved', cls: 'bg-accent-500 text-ink-900' },
  adopted: { label: 'Adopted', cls: 'bg-white text-brand-700' },
  fostered: { label: 'Fostered', cls: 'bg-white text-brand-700' },
  withdrawn: { label: 'Hidden', cls: 'bg-ink-900/70 text-white' },
};

export const ShelterPetsPanel = ({ pets = [], requests = [], onPost, className = '' }) => {
  const [filter, setFilter] = useState('available');
  const pendingFor = (id) => requests.filter((r) => r.status === 'pending' && (r.pet?._id || r.pet) === id).length;
  const tabs = [
    { key: 'available', label: 'Available', test: (p) => p.status === 'available' },
    { key: 'homed', label: 'Adopted / fostered', test: (p) => ['adopted', 'fostered', 'pending'].includes(p.status) },
    { key: 'all', label: 'All', test: () => true },
  ];
  const test = tabs.find((t) => t.key === filter)?.test || (() => true);
  const list = pets.filter(test);

  return (
    <Card className={`min-w-0 ${className}`}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Your Adoptable Pets</h2>
        <Link to="/adoption"><Button size="xs" variant="outline">All listings</Button></Link>
      </CardHeader>
      <CardBody className="space-y-4">
        <PillTabs
          id="shelter-pets"
          tabs={tabs.map((t) => ({ key: t.key, label: t.label, count: pets.filter(t.test).length }))}
          active={filter}
          onChange={setFilter}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
          {list.slice(0, 5).map((p, i) => {
            const st = PET_STATUS[p.status] || PET_STATUS.available;
            const waiting = pendingFor(p._id);
            return (
              <motion.div key={p._id} {...rise(i)} whileHover={{ y: -4 }}>
                <Link to={`/adoption/${p._id}`} className="group relative block h-52 overflow-hidden rounded-2xl shadow-sm sm:h-56">
                  <SafeImage src={petPhoto(p)} alt={p.name} wrapperClassName="h-full w-full" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/10 to-transparent" />
                  <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${st.cls}`}>{st.label}</span>
                  {waiting > 0 && (
                    <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-extrabold text-brand-700 shadow">
                      {waiting}
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-2.5 text-white">
                    <p className="truncate font-display text-base font-bold text-white">{p.name}</p>
                    <p className="truncate text-[11px] capitalize text-white/80">
                      {[p.species, p.breed].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
          {onPost && (
            <motion.button
              type="button"
              onClick={onPost}
              {...rise(Math.min(list.length, 5))}
              whileHover={{ y: -4 }}
              className="flex h-52 flex-col items-center justify-center gap-2 rounded-2xl border-2 sm:h-56 border-dashed border-line text-sm font-bold text-ink-500 transition hover:border-brand-400 hover:text-brand-700"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Plus className="h-5 w-5" />
              </span>
              Post a pet
            </motion.button>
          )}
        </div>
        {list.length === 0 && (
          <p className="text-center text-xs text-ink-500">No pets in this list.</p>
        )}
      </CardBody>
    </Card>
  );
};

/* ---------------- Volunteer shifts ---------------- */
export const ShelterVolunteerPanel = ({ opportunities = [], className = '' }) => {
  const today = startOfToday();
  const upcoming = opportunities
    .filter((o) => new Date(o.date) >= today && o.status !== 'cancelled')
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const past = opportunities
    .filter((o) => !upcoming.includes(o))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const [tab, setTab] = useState(null);
  const active = tab || (upcoming.length ? 'upcoming' : 'past');
  const list = active === 'upcoming' ? upcoming : past;

  return (
    <Card className={`min-w-0 ${className}`}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Volunteer Shifts</h2>
        <Link to="/volunteer"><Button size="xs" variant="outline">Manage</Button></Link>
      </CardHeader>
      <CardBody className="space-y-4">
        <PillTabs
          id="shelter-vol"
          tabs={[
            { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
            { key: 'past', label: 'Past', count: past.length },
          ]}
          active={active}
          onChange={setTab}
        />
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line py-8 text-center">
            <Users className="h-6 w-6 text-ink-500" />
            <p className="text-sm font-bold text-ink-900">
              {active === 'upcoming' ? 'No upcoming shifts' : 'No past shifts yet'}
            </p>
            <Link to="/volunteer" className="text-xs font-bold text-brand-600 hover:underline">
              Post a volunteer shift →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {list.slice(0, 6).map((o, i) => {
              const d = new Date(o.date);
              const joined = (o.volunteers || []).length;
              const need = o.requiredVolunteers || 0;
              const pct = need ? Math.min(100, (joined / need) * 100) : 0;
              const isPast = active === 'past';
              const label =
                o.status === 'cancelled'
                  ? 'Cancelled'
                  : o.status === 'completed'
                  ? 'Completed'
                  : isPast
                  ? 'Ended'
                  : joined >= need && need > 0
                  ? 'Full'
                  : 'Open';
              return (
                <motion.div key={o._id} {...rise(i)}>
                  <Link
                    to="/volunteer"
                    className={`group flex h-full gap-3 rounded-2xl border bg-surface p-3.5 transition hover:border-brand-300 hover:shadow-sm ${
                      isPast ? 'border-line opacity-80' : 'border-line'
                    }`}
                  >
                    <div
                      className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-xl py-2 ${
                        isPast ? 'bg-surface-2 text-ink-500' : 'bg-brand-50 text-brand-700'
                      }`}
                    >
                      <span className="text-[10px] font-extrabold uppercase">{d.toLocaleDateString('en-GB', { month: 'short' })}</span>
                      <span className="font-display text-xl font-bold leading-none">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-sm font-bold text-ink-900">{o.title}</p>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            label === 'Open' ? 'bg-brand-500 text-white' : 'bg-surface-2 text-ink-500'
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-500">
                        <MapPin className="h-3 w-3" />
                        {[o.location?.area, o.location?.city].filter(Boolean).join(', ') || '—'}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {(o.volunteers || []).slice(0, 3).map((v) => (
                            <span
                              key={v._id || v}
                              title={v.name}
                              className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface bg-brand-500 text-[9px] font-extrabold text-white"
                            >
                              {String(v.name || '?').slice(0, 1).toUpperCase()}
                            </span>
                          ))}
                        </div>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                          <motion.div
                            className="h-full rounded-full bg-brand-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6 }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-ink-700">
                          {joined}/{need}
                        </span>
                      </div>
                      {isPast && o.completedVolunteers?.length > 0 && (
                        <p className="mt-1 text-[11px] font-bold text-brand-700">
                          {o.completedVolunteers.length} marked as completed
                        </p>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
        {list.length > 6 && (
          <Link to="/volunteer" className="flex items-center justify-center gap-1 text-xs font-bold text-brand-600 hover:underline">
            See all {list.length} shifts <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </CardBody>
    </Card>
  );
};

