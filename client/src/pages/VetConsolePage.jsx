import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronDown,
  Repeat,
  Building2,
  CalendarCheck,
  CalendarClock,
  Check,
  Clock,
  Copy,
  History,
  Inbox,
  LocateFixed,
  Mail,
  MapPin,
  PawPrint,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import RescueMap from '../components/rescue/RescueMap';
import { rescuePhoto } from '../components/rescue/rescueMapShared';
import ClinicPhoto from '../components/vets/ClinicPhoto';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SkeletonCard,
  Switch,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { resolveMediaUrl } from '../utils/media';
import { formatDate } from '../utils/formatters';
import {
  getFriendlyErrorMessage,
  isValidEmail,
  isValidPhone,
  PHONE_ERROR,
  EMAIL_ERROR,
} from '../utils/validators';

// Pakistan's rough bounding box, so a clinic pin cannot land in the sea or abroad.
const PK_BOUNDS = { minLat: 23.5, maxLat: 37.2, minLng: 60.8, maxLng: 77.9 };

const validateClinicForm = (form) => {
  const errors = {};
  const name = form.name.trim();
  if (!name) errors.name = 'Clinic name is required.';
  else if (name.length < 3) errors.name = 'Clinic name must be at least 3 characters.';
  else if (name.length > 120) errors.name = 'Clinic name cannot exceed 120 characters.';

  if (!form.phone.trim()) errors.phone = 'Phone number is required.';
  else if (!isValidPhone(form.phone)) errors.phone = PHONE_ERROR;

  if (form.email.trim() && !isValidEmail(form.email)) errors.email = EMAIL_ERROR;

  if (form.website.trim()) {
    try {
      const url = new URL(form.website.trim());
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('bad');
    } catch {
      errors.website = 'Website must be a full link starting with https://';
    }
  }

  const city = form.city.trim();
  if (!city) errors.city = 'City is required.';
  else if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(city)) errors.city = 'City can only contain letters and spaces.';

  if (form.address.trim().length < 5) errors.address = 'Enter the full clinic address (at least 5 characters).';

  const lat = Number(form.lat);
  const lng = Number(form.lng);
  if (form.lat === '' || !Number.isFinite(lat)) errors.lat = 'Latitude must be a number.';
  else if (lat < PK_BOUNDS.minLat || lat > PK_BOUNDS.maxLat) errors.lat = 'Latitude must be inside Pakistan (23.5 to 37.2).';
  if (form.lng === '' || !Number.isFinite(lng)) errors.lng = 'Longitude must be a number.';
  else if (lng < PK_BOUNDS.minLng || lng > PK_BOUNDS.maxLng) errors.lng = 'Longitude must be inside Pakistan (60.8 to 77.9).';

  if (!form.petTypesTreated.length) errors.petTypesTreated = 'Choose at least one pet type.';

  (form.timings || []).forEach((t) => {
    if (!t.isClosed && (!t.open || !t.close || t.open === t.close)) {
      errors.timings = `Check the opening and closing time for ${t.day}.`;
    }
  });

  form.doctors.forEach((doc, idx) => {
    if (doc.name.trim() && !doc.specialization?.trim()) {
      errors[`doctor-${idx}`] = 'Add a specialization for this doctor.';
    }
  });
  return errors;
};

const SERVICE_OPTIONS = [
  'emergency',
  'vaccination',
  'surgery',
  'dental',
  'grooming',
  'home-visit',
  'exotic-care',
  'boarding',
  'diagnostics',
];

const PET_SPECIES_OPTIONS = [
  'dog',
  'cat',
  'bird',
  'rabbit',
  'fish',
  'turtle',
  'hamster',
];

const STATUS_BADGE = {
  pending: { label: 'Pending', variant: 'upcoming' },
  confirmed: { label: 'Confirmed', variant: 'done' },
  rejected: { label: 'Declined', variant: 'danger' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'default' },
  expired: { label: 'Expired', variant: 'default' },
};

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Starting point when a clinic has no hours saved yet.
const DEFAULT_TIMINGS = WEEK_DAYS.map((day) => ({
  day,
  open: '09:00',
  close: '18:00',
  isClosed: day === 'Sun',
}));

const fullTimings = (timings = []) =>
  WEEK_DAYS.map((day) => {
    const found = (timings || []).find((t) => t.day === day);
    return found
      ? { day, open: found.open || '09:00', close: found.close || '18:00', isClosed: Boolean(found.isClosed) }
      : { day, open: '09:00', close: '18:00', isClosed: true };
  });

const EMPTY_FORM = {
  name: '',
  address: '',
  city: 'Islamabad',
  area: '',
  phone: '',
  email: '',
  website: '',
  lat: '33.7215',
  lng: '73.0551',
  isEmergency: false,
  homeVisit: false,
  services: ['vaccination'],
  petTypesTreated: ['dog', 'cat'],
  doctors: [],
  timings: DEFAULT_TIMINGS,
  hoursSaved: false,
};

const formFromClinic = (c) => ({
  name: c.name || '',
  address: c.address || '',
  city: c.city || 'Islamabad',
  area: c.area || '',
  phone: c.phone || '',
  email: c.email || '',
  website: c.website || '',
  lat: String(c.location?.coordinates?.[1] ?? '33.7215'),
  lng: String(c.location?.coordinates?.[0] ?? '73.0551'),
  isEmergency: Boolean(c.isEmergency),
  homeVisit: Boolean(c.homeVisit),
  services: c.services || [],
  petTypesTreated: c.petTypesTreated || ['dog', 'cat'],
  doctors: c.doctors || [],
  timings: c.timings?.length ? fullTimings(c.timings) : DEFAULT_TIMINGS,
  hoursSaved: Boolean(c.timings?.length),
});

// An unanswered request whose day passed is closed automatically with this note.
const isExpired = (a) =>
  a.status === 'cancelled' && /^expired/i.test(String(a.vetResponseNote || ''));
const statusKey = (a) => (isExpired(a) ? 'expired' : a.status);
const petNameOf = (a) => a.petName || a.pet?.name || a.adoptablePet?.name || '';
const petSpeciesOf = (a) => a.pet?.species || a.adoptablePet?.species || '';
const endOfToday = () => new Date(new Date().setHours(23, 59, 59, 999));
const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));
const visitHasCome = (a) => Boolean(a.date) && new Date(a.date) <= endOfToday();

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay: Math.min(i, 8) * 0.04, ease: 'easeOut' },
});

// "16:00" → "4:00 PM"
const fmtTime = (t = '') => {
  const [h, m] = String(t).split(':').map(Number);
  if (!Number.isFinite(h)) return t;
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

const petPhotoOf = (a) => {
  const own = resolveMediaUrl(a.pet?.photo || a.adoptablePet?.photos?.[0]);
  if (own) return { src: own, position: '50% 50%' };
  return rescuePhoto({ animalType: petSpeciesOf(a) });
};

const clinicHasHours = (c) => c.isEmergency || (c.timings || []).length > 0;

const SectionCard = ({ icon: Icon, title, hint, action, children, index = 0 }) => (
  <motion.section
    {...rise(index)}
    className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
  >
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-display text-lg font-bold text-ink-900">{title}</h3>
          {hint && <p className="mt-0.5 text-xs text-ink-500">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
    {children}
  </motion.section>
);

const ToggleChip = ({ active, onClick, children }) => (
  <motion.button
    type="button"
    whileTap={{ scale: 0.94 }}
    onClick={onClick}
    aria-pressed={active}
    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold capitalize transition ${
      active
        ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
        : 'border-line bg-surface text-ink-700 hover:border-brand-300 hover:text-ink-900'
    }`}
  >
    {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 opacity-50" />}
    {children}
  </motion.button>
);

// One appointment. `compact` is used for past and closed visits (no actions).
const VisitCard = ({ appt, index, compact, confirmCancelId, setConfirmCancelId, onUpdate }) => {
  const st = STATUS_BADGE[statusKey(appt)] || STATUS_BADGE.pending;
  const petName = petNameOf(appt);
  const species = petSpeciesOf(appt);
  const photo = petPhotoOf(appt);
  const d = new Date(appt.date);
  const isPending = appt.status === 'pending';
  const asking = confirmCancelId === appt._id;

  return (
    <motion.article
      layout
      {...rise(index)}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
      className={`group relative overflow-hidden rounded-2xl border bg-surface shadow-sm transition-shadow hover:shadow-soft-lg ${
        isPending ? 'border-brand-300' : 'border-line'
      } ${compact ? 'opacity-90' : ''}`}
    >
      {isPending && <span className="absolute inset-y-0 left-0 w-1 bg-brand-500" aria-hidden="true" />}
      <div className={`flex flex-col gap-4 sm:flex-row sm:items-center ${compact ? 'p-3' : 'p-4 sm:p-5'}`}>
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
          <div
            className={`flex shrink-0 flex-col items-center rounded-2xl py-2 ${
              compact ? 'w-14 bg-surface-2 text-ink-700' : 'w-16 bg-brand-50 text-brand-700'
            }`}
          >
            <span className="text-[10px] font-extrabold uppercase">
              {d.toLocaleDateString('en-GB', { month: 'short' })}
            </span>
            <span className={`font-display font-bold leading-none ${compact ? 'text-lg' : 'text-2xl'}`}>
              {d.getDate()}
            </span>
            <span className="mt-0.5 text-[10px] font-bold">{fmtTime(appt.time)}</span>
          </div>
          <div className={`relative shrink-0 overflow-hidden rounded-2xl ${compact ? 'h-12 w-12' : 'h-16 w-16'}`}>
            <SafeImage
              src={photo.src}
              alt=""
              wrapperClassName="h-full w-full"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              style={{ objectPosition: photo.position }}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className={`font-display font-bold text-ink-900 ${compact ? 'text-base' : 'text-lg'}`}>
                {petName || 'Pet'}
                {species && <span className="ml-1.5 text-xs font-semibold capitalize text-ink-500">{species}</span>}
              </p>
              <Badge variant={st.variant} dot size="sm">
                {st.label}
              </Badge>
              {appt.adoptablePet && !appt.pet && (
                <Badge variant="subtle" size="sm">
                  Adoption visit
                </Badge>
              )}
            </div>
            <p className="truncate text-sm text-ink-700">
              <span className="font-bold text-ink-900">{appt.user?.name || 'Pet parent'}</span>
              {appt.reason ? ` · ${appt.reason}` : ''}
            </p>
            {!compact && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" /> {appt.clinic?.name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Stethoscope className="h-3.5 w-3.5" /> {appt.doctor || 'Any available doctor'}
                </span>
                {appt.user?.phone ? (
                  <a href={`tel:${appt.user.phone}`} className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
                    <Phone className="h-3.5 w-3.5" /> {appt.user.phone}
                  </a>
                ) : appt.user?.email ? (
                  <a href={`mailto:${appt.user.email}`} className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
                    <Mail className="h-3.5 w-3.5" /> {appt.user.email}
                  </a>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {!compact && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {isPending && (
              <>
                <Button size="sm" onClick={() => onUpdate(appt._id, 'confirmed')} leftIcon={<Check className="h-4 w-4" />}>
                  Accept
                </Button>
                <Button size="sm" variant="outline" onClick={() => onUpdate(appt._id, 'rejected')} leftIcon={<X className="h-4 w-4" />}>
                  Decline
                </Button>
              </>
            )}
            {appt.status === 'confirmed' &&
              (asking ? (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-2 rounded-xl bg-danger-50 px-3 py-1.5">
                  <span className="text-xs font-bold text-ink-900">Cancel this visit?</span>
                  <Button size="xs" variant="danger" onClick={() => onUpdate(appt._id, 'cancelled')}>
                    Yes, cancel
                  </Button>
                  <Button size="xs" variant="outline" onClick={() => setConfirmCancelId('')}>
                    Keep
                  </Button>
                </motion.div>
              ) : (
                <>
                  {visitHasCome(appt) ? (
                    <Button size="sm" onClick={() => onUpdate(appt._id, 'completed')} leftIcon={<Check className="h-4 w-4" />}>
                      Mark Completed
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink-500">
                      <Clock className="h-3.5 w-3.5" /> Complete on {formatDate(appt.date)}
                    </span>
                  )}
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirmCancelId(appt._id)}>
                    Cancel
                  </Button>
                </>
              ))}
          </div>
        )}
      </div>
    </motion.article>
  );
};

const PICKER_FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'waiting', label: 'Awaiting check', test: (c) => !c.isVerified },
  { key: 'verified', label: 'Verified', test: (c) => c.isVerified },
  { key: 'nohours', label: 'No hours set', test: (c) => !clinicHasHours(c) },
];

const ClinicThumb = ({ clinic, size = 'h-12 w-12' }) => (
  <div className={`${size} shrink-0 overflow-hidden rounded-xl`}>
    <ClinicPhoto
      clinic={clinic}
      width={120}
      height={120}
      className={size}
      fallback={
        <div className={`flex ${size} items-center justify-center bg-brand-500 text-xs font-extrabold text-white`}>
          {clinic.name?.slice(0, 2).toUpperCase()}
        </div>
      }
    />
  </div>
);

// Pop-up to choose a clinic: search + quick filters, scrolls on its own while the page stays still.
const ClinicPickerModal = ({ isOpen, onClose, clinics, selectedId, onPick, allowAll = false, title, counts = {} }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const test = PICKER_FILTERS.find((f) => f.key === filter)?.test || (() => true);
  const list = clinics.filter(
    (c) => test(c) && `${c.name} ${c.area} ${c.city}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const pick = (id) => {
    onPick(id);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" title={title} subtitle={`${clinics.length} clinics`} icon={Building2}>
      <div className="space-y-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, area or city…"
            className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm placeholder:text-ink-500 focus:border-brand-500 focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PICKER_FILTERS.map((f) => {
            const on = f.key === filter;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                  on ? 'border-brand-500 bg-brand-500 text-white' : 'border-line bg-surface text-ink-700 hover:border-brand-300'
                }`}
              >
                {f.label} <span className={on ? 'text-white/80' : 'text-ink-500'}>{clinics.filter(f.test).length}</span>
              </button>
            );
          })}
        </div>
        <div className="max-h-[55vh] overflow-y-auto pr-1">
          <div className="grid gap-2 sm:grid-cols-2">
            {allowAll && !query && filter === 'all' && (
              <button
                type="button"
                onClick={() => pick('all')}
                className={`flex items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition sm:col-span-2 ${
                  selectedId === 'all' ? 'border-brand-500 bg-brand-50' : 'border-line hover:border-brand-300'
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500 text-white">
                  <Building2 className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-ink-900">All my clinics</p>
                  <p className="text-xs text-ink-500">Show visits from every clinic</p>
                </div>
                {selectedId === 'all' && <Check className="h-5 w-5 text-brand-600" />}
              </button>
            )}
            {list.map((c, i) => {
              const on = c._id === selectedId;
              const n = counts[c._id] || 0;
              return (
                <motion.button
                  key={c._id}
                  type="button"
                  {...rise(i)}
                  onClick={() => pick(c._id)}
                  className={`group flex items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition ${
                    on ? 'border-brand-500 bg-brand-50' : 'border-line hover:border-brand-300 hover:shadow-sm'
                  }`}
                >
                  <ClinicThumb clinic={c} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink-900">{c.name}</p>
                    <p className="truncate text-xs text-ink-500">{[c.area, c.city].filter(Boolean).join(', ')}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${c.isVerified ? 'bg-brand-500 text-white' : 'bg-surface-2 text-ink-500'}`}>
                        {c.isVerified ? 'Verified' : 'Awaiting check'}
                      </span>
                      {!clinicHasHours(c) && (
                        <span className="rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-extrabold text-ink-700">No hours</span>
                      )}
                      {n > 0 && (
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-700">{n} visits</span>
                      )}
                    </div>
                  </div>
                  {on && <Check className="h-5 w-5 shrink-0 text-brand-600" />}
                </motion.button>
              );
            })}
          </div>
          {list.length === 0 && <p className="py-10 text-center text-sm text-ink-500">No clinic matches this search.</p>}
        </div>
      </div>
    </Modal>
  );
};

const GROUP_META = {
  pending: { icon: Inbox, label: 'Needs answer' },
  upcoming: { icon: CalendarClock, label: 'Upcoming' },
  toclose: { icon: CalendarCheck, label: 'To close' },
  rest: { icon: History, label: 'Past' },
};

const VetConsolePage = () => {
  // A link like /vet-console?tab=clinic&clinic=ID opens that clinic for editing.
  const [searchParams] = useSearchParams();
  const linkedClinicId = searchParams.get('clinic') || '';
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'clinic' ? 'clinic' : 'appointments'
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [clinics, setClinics] = useState([]);
  const [selectedClinicId, setSelectedClinicId] = useState('');
  const [appointments, setAppointments] = useState([]);

  // Editable clinic form state
  const [clinicForm, setClinicForm] = useState(EMPTY_FORM);
  // Appointment list: which clinic to show, and which visit is waiting for "Yes, cancel"
  const [apptClinic, setApptClinic] = useState('all');
  const [confirmCancelId, setConfirmCancelId] = useState('');
  const [savingClinic, setSavingClinic] = useState(false);
  const [apptFilter, setApptFilter] = useState('all');
  const [pastLimit, setPastLimit] = useState(10);
  const [pickerFor, setPickerFor] = useState(''); // '' | 'appointments' | 'clinic'
  const [clinicErrors, setClinicErrors] = useState({});

  const updateClinicField = (key) => (e) => {
    const value = e.target.value;
    setClinicForm((p) => ({ ...p, [key]: value }));
    if (clinicErrors[key]) setClinicErrors((prev) => ({ ...prev, [key]: '' }));
  };

  // keepId: stay on this clinic after reloading (e.g. after saving it).
  const loadConsole = useCallback(async (keepId) => {
    if (typeof keepId !== 'string') keepId = '';
    setLoading((was) => (keepId ? was : true));
    setErrorMsg('');
    try {
      const [clinicsRes, apptsRes] = await Promise.all([
        api.get('/clinics/my'),
        api.get('/appointments/clinic'),
      ]);
      const myClinics = clinicsRes.data?.data?.clinics || [];
      setClinics(myClinics);
      setAppointments(apptsRes.data?.data?.appointments || []);

      const pick = myClinics.find((c) => c._id === keepId) || myClinics[0];
      if (pick) {
        setSelectedClinicId(pick._id);
        setClinicForm(formFromClinic(pick));
      } else {
        setSelectedClinicId('');
        setClinicForm(EMPTY_FORM);
      }
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConsole(linkedClinicId);
  }, [loadConsole, linkedClinicId]);

  // Needs an answer first (soonest visit first), then upcoming confirmed visits,
  // then everything that is past or closed (newest first).
  const apptGroups = useMemo(() => {
    const list = appointments.filter(
      (a) => apptClinic === 'all' || (a.clinic?._id || a.clinic) === apptClinic
    );
    const byDate = (a, b) => new Date(a.date) - new Date(b.date);
    const pending = list.filter((a) => a.status === 'pending').sort(byDate);
    const upcoming = list
      .filter((a) => a.status === 'confirmed' && new Date(a.date) >= startOfToday())
      .sort(byDate);
    // Confirmed visits from earlier days that were never marked completed or cancelled.
    const toClose = list
      .filter((a) => a.status === 'confirmed' && new Date(a.date) < startOfToday())
      .sort(byDate);
    const rest = list
      .filter((a) => !pending.includes(a) && !upcoming.includes(a) && !toClose.includes(a))
      .sort((a, b) => -byDate(a, b));
    return [
      { key: 'pending', title: 'Waiting for your answer', items: pending },
      { key: 'upcoming', title: 'Upcoming confirmed visits', items: upcoming },
      { key: 'toclose', title: 'Past visits to close: did they come?', items: toClose },
      { key: 'rest', title: 'Past and closed', items: rest },
    ];
  }, [appointments, apptClinic]);

  const handleSelectClinic = (id) => {
    setSelectedClinicId(id);
    setClinicErrors({});
    const found = clinics.find((c) => c._id === id);
    if (found) setClinicForm(formFromClinic(found));
  };

  // A second branch or a new clinic: start from an empty form.
  const handleNewClinic = () => {
    setSelectedClinicId('');
    setClinicErrors({});
    setClinicForm(EMPTY_FORM);
  };

  const setTiming = (day, field, value) => {
    setClinicForm((prev) => ({
      ...prev,
      timings: prev.timings.map((t) => (t.day === day ? { ...t, [field]: value } : t)),
    }));
    if (clinicErrors.timings) setClinicErrors((prev) => ({ ...prev, timings: '' }));
  };

  // Copy Monday's hours to Tuesday–Saturday.
  const copyMondayToWeekdays = () => {
    setClinicForm((prev) => {
      const mon = prev.timings.find((t) => t.day === 'Mon');
      return {
        ...prev,
        timings: prev.timings.map((t) =>
          ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'].includes(t.day)
            ? { ...t, open: mon.open, close: mon.close, isClosed: mon.isClosed }
            : t
        ),
      };
    });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setClinicForm((p) => ({
          ...p,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        toast.success('Pin moved to your current location.');
      },
      () => toast.error('Could not get your location. Click the map instead.'),
      { timeout: 8000 }
    );
  };

  const handleUpdateAppointment = async (apptId, status) => {
    try {
      const res = await api.patch(`/appointments/${apptId}/status`, {
        status,
        vetResponseNote:
          status === 'confirmed'
            ? 'Confirmed! Please bring any prior vaccination cards.'
            : status === 'rejected'
            ? 'Requested slot unavailable; please choose another time.'
            : status === 'cancelled'
            ? 'The clinic had to cancel this visit. Please book another time.'
            : '',
      });
      setConfirmCancelId('');
      setAppointments((prev) =>
        prev.map((a) => (a._id === apptId ? res.data.data.appointment : a))
      );
      toast.success(
        status === 'confirmed'
          ? 'Visit confirmed. The pet owner has been told.'
          : status === 'rejected'
          ? 'Request declined. The pet owner has been told.'
          : status === 'cancelled'
          ? 'Visit cancelled. The pet owner has been told.'
          : 'Visit marked as completed.'
      );
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const toggleArrayField = (key, value) => {
    setClinicForm((prev) => {
      const list = prev[key] || [];
      return {
        ...prev,
        [key]: list.includes(value)
          ? list.filter((item) => item !== value)
          : [...list, value],
      };
    });
  };

  const handleAddDoctor = () => {
    setClinicForm((prev) => ({
      ...prev,
      doctors: [
        ...prev.doctors,
        {
          name: '',
          specialization: 'General Veterinary',
          qualification: 'DVM',
          availability: 'Mon–Sat · 09:00–18:00',
        },
      ],
    }));
  };

  const handleDoctorChange = (idx, field, val) => {
    setClinicForm((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d, i) =>
        i === idx ? { ...d, [field]: val } : d
      ),
    }));
  };

  const handleRemoveDoctor = (idx) => {
    setClinicForm((prev) => ({
      ...prev,
      doctors: prev.doctors.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveClinic = async (e) => {
    e.preventDefault();
    const errors = validateClinicForm(clinicForm);
    setClinicErrors(errors);
    const firstError = Object.values(errors).find(Boolean);
    if (firstError) {
      toast.error(firstError);
      return;
    }
    setSavingClinic(true);
    try {
      const payload = {
        name: clinicForm.name,
        address: clinicForm.address,
        city: clinicForm.city,
        area: clinicForm.area,
        phone: clinicForm.phone.trim(),
        email: clinicForm.email.trim(),
        website: clinicForm.website.trim(),
        isEmergency: clinicForm.isEmergency,
        homeVisit: clinicForm.homeVisit,
        services: clinicForm.services,
        petTypesTreated: clinicForm.petTypesTreated,
        doctors: clinicForm.doctors.filter((d) => d.name.trim()),
        timings: clinicForm.timings,
        location: {
          type: 'Point',
          coordinates: [Number(clinicForm.lng), Number(clinicForm.lat)],
        },
      };

      let keepId = selectedClinicId;
      if (selectedClinicId) {
        const res = await api.put(`/clinics/${selectedClinicId}`, payload);
        toast.success(res.data?.message || 'Clinic profile updated!', {
          duration: res.data?.data?.needsReview ? 6000 : 3000,
        });
      } else {
        const res = await api.post('/clinics', payload);
        keepId = res.data?.data?.clinic?._id || '';
        toast.success('Clinic added! An admin will verify it before it shows the Verified badge.');
      }
      await loadConsole(keepId);
    } catch (error) {
      if (Array.isArray(error?.errors)) {
        const mapped = {};
        error.errors.forEach((item) => {
          if (item?.field) mapped[item.field.replace('location.coordinates', 'lat')] = item.message;
        });
        setClinicErrors((prev) => ({ ...prev, ...mapped }));
      }
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setSavingClinic(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={errorMsg} onRetry={loadConsole} />
      </div>
    );
  }

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const todayCount = appointments.filter(
    (a) => a.status === 'confirmed' && new Date(a.date).toDateString() === new Date().toDateString()
  ).length;
  const toCloseCount = apptGroups.find((g) => g.key === 'toclose')?.items.length || 0;
  const selectedClinic = clinics.find((c) => c._id === selectedClinicId) || null;
  const isDirty =
    JSON.stringify(clinicForm) !==
    JSON.stringify(selectedClinic ? formFromClinic(selectedClinic) : EMPTY_FORM);
  const apptCounts = appointments.reduce((acc, a) => {
    const id = a.clinic?._id || a.clinic;
    acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});
  const apptClinicObj = clinics.find((c) => c._id === apptClinic);
  const shownGroups = apptGroups.filter(
    (g) => g.items.length > 0 && (apptFilter === 'all' || apptFilter === g.key)
  );
  const pinOk = Number.isFinite(Number(clinicForm.lat)) && Number.isFinite(Number(clinicForm.lng));

  const goTo = (tab, filter) => {
    setActiveTab(tab);
    if (filter) setApptFilter(filter);
  };

  const heroStats = [
    { label: 'Need answer', value: pendingCount, onClick: () => goTo('appointments', 'pending') },
    { label: 'Visits today', value: todayCount, onClick: () => goTo('appointments', 'upcoming') },
    { label: 'To close', value: toCloseCount, onClick: () => goTo('appointments', 'toclose') },
    { label: 'Clinics', value: clinics.length, onClick: () => goTo('clinic') },
  ];

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Photo header with live counts */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl shadow-soft-lg"
      >
        <div className="absolute inset-0">
          <SafeImage
            src={IMAGES.VET_CHECKUP}
            alt=""
            wrapperClassName="h-full w-full"
            className="h-full w-full object-cover"
            style={{ objectPosition: '70% 40%' }}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-brand-900 via-brand-900/85 to-brand-900/30" />
        <div className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
              <Stethoscope className="h-3.5 w-3.5" /> Veterinary Clinic Portal
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">Clinic &amp; Appointment Console</h1>
            <p className="mt-2 text-sm text-white/80">
              Answer booking requests, close finished visits, and keep each clinic&apos;s hours, services and doctors up to date.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[440px]">
            {heroStats.map((st, i) => (
              <motion.button
                key={st.label}
                type="button"
                onClick={st.onClick}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.06 }}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-white/15 bg-white/10 px-3 py-3 text-left text-white backdrop-blur transition hover:bg-white/20"
              >
                <span className="block font-display text-2xl font-bold">{st.value}</span>
                <span className="block text-[11px] font-bold text-white/75">{st.label}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </motion.header>

      {/* Tabs */}
      <div className="inline-flex w-full gap-1 rounded-2xl border border-line bg-surface p-1 shadow-sm sm:w-auto">
        {[
          { id: 'appointments', label: 'Appointments', icon: CalendarCheck, count: pendingCount },
          { id: 'clinic', label: 'Clinics & Doctors', icon: Building2, count: clinics.length },
        ].map((t) => {
          const on = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors sm:flex-none ${
                on ? 'text-white' : 'text-ink-700 hover:text-ink-900'
              }`}
            >
              {on && (
                <motion.span
                  layoutId="console-tab"
                  className="absolute inset-0 rounded-xl bg-brand-500 shadow-sm"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <t.icon className="relative h-4 w-4" />
              <span className="relative">{t.label}</span>
              <span className={`relative rounded-full px-2 py-0.5 text-[11px] ${on ? 'bg-white/20' : 'bg-surface-2'}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'appointments' ? (
          <motion.div
            key="appointments"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Filter chips + clinic picker */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {[{ key: 'all', label: 'All', icon: CalendarCheck }, ...apptGroups.map((g) => ({ key: g.key, ...GROUP_META[g.key] }))].map((f) => {
                  const count =
                    f.key === 'all'
                      ? apptGroups.reduce((n, g) => n + g.items.length, 0)
                      : apptGroups.find((g) => g.key === f.key)?.items.length || 0;
                  const on = apptFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setApptFilter(f.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        on
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : 'border-line bg-surface text-ink-700 hover:border-brand-300'
                      }`}
                    >
                      <f.icon className="h-3.5 w-3.5" />
                      {f.label}
                      <span className={`rounded-full px-1.5 text-[10px] ${on ? 'bg-white/20' : 'bg-surface-2'}`}>{count}</span>
                    </button>
                  );
                })}
              </div>
              {clinics.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPickerFor('appointments')}
                  className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-2 pr-3 text-left shadow-sm transition hover:border-brand-300 sm:w-72"
                >
                  {apptClinicObj ? (
                    <ClinicThumb clinic={apptClinicObj} size="h-9 w-9" />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
                      <Building2 className="h-4 w-4" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-ink-500">Showing</span>
                    <span className="block truncate text-sm font-bold text-ink-900">{apptClinicObj?.name || 'All my clinics'}</span>
                  </span>
                  <ChevronDown className="h-4 w-4 text-ink-500" />
                </button>
              )}
            </div>

            {shownGroups.length === 0 ? (
              <div className="rounded-3xl border border-line bg-surface p-6">
                <EmptyState
                  illustration="tasks"
                  title={apptFilter === 'all' ? 'No appointments yet' : 'Nothing here right now'}
                  description="When pet parents book visits at your clinics, they appear right here."
                />
              </div>
            ) : (
              shownGroups.map((group) => {
                const meta = GROUP_META[group.key];
                const isPast = group.key === 'rest';
                const items = isPast ? group.items.slice(0, pastLimit) : group.items;
                return (
                  <section key={group.key} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <meta.icon className="h-4 w-4" />
                      </span>
                      <h2 className="font-display text-lg font-bold text-ink-900">{group.title}</h2>
                      <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-ink-700">
                        {group.items.length}
                      </span>
                    </div>
                    <div className="space-y-3">
                      <AnimatePresence initial={false} mode="popLayout">
                        {items.map((appt, i) => (
                          <VisitCard
                            key={appt._id}
                            appt={appt}
                            index={i}
                            compact={isPast}
                            confirmCancelId={confirmCancelId}
                            setConfirmCancelId={setConfirmCancelId}
                            onUpdate={handleUpdateAppointment}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                    {isPast && group.items.length > pastLimit && (
                      <Button variant="outline" size="sm" className="w-full" onClick={() => setPastLimit((n) => n + 10)}>
                        Show more past visits ({group.items.length - pastLimit} left)
                      </Button>
                    )}
                  </section>
                );
              })
            )}
          </motion.div>
        ) : (
          <motion.div
            key="clinic"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {/* Editor */}
            <form onSubmit={handleSaveClinic} noValidate className="min-w-0 space-y-5">
              <motion.div
                key={selectedClinicId || 'new'}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative h-56 overflow-hidden rounded-3xl shadow-soft-lg"
              >
                {selectedClinic ? (
                  <div className="absolute inset-0">
                  <ClinicPhoto
                    clinic={selectedClinic}
                    width={900}
                    height={360}
                    loading="eager"
                    className="h-full w-full"
                    fallback={
                      <div className="absolute inset-0"><SafeImage src={IMAGES.HOSPITAL} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover" /></div>
                    }
                  />
                  </div>
                ) : (
                  <div className="absolute inset-0"><SafeImage src={IMAGES.HOSPITAL} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/50 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5 text-white">
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap gap-1.5">
                      {selectedClinic ? (
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${selectedClinic.isVerified ? 'bg-white text-brand-700' : 'bg-white/20 text-white'}`}>
                          {selectedClinic.isVerified ? '✓ Verified' : 'Awaiting admin check'}
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold">New clinic</span>
                      )}
                      {clinicForm.isEmergency && (
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold">24/7</span>
                      )}
                    </div>
                    <h2 className="truncate font-display text-2xl font-bold text-white">
                      {clinicForm.name || 'Name your clinic'}
                    </h2>
                    <p className="flex items-center gap-1 text-xs text-white/80">
                      <MapPin className="h-3.5 w-3.5" />
                      {[clinicForm.area, clinicForm.city].filter(Boolean).join(', ') || 'Add the city and area below'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {clinics.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setPickerFor('clinic')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-brand-700 shadow-sm transition hover:scale-[1.03]"
                      >
                        <Repeat className="h-3.5 w-3.5" /> Switch clinic ({clinics.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleNewClinic}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold backdrop-blur transition hover:bg-white/25"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add clinic
                    </button>
                    {selectedClinic && (
                      <Link
                        to={`/vets/${selectedClinic._id}`}
                        className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold backdrop-blur transition hover:bg-white/25"
                      >
                        Public page <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>

              <SectionCard icon={Building2} title="Clinic details" hint="What pet owners see on your clinic card." index={1}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Clinic Name" required value={clinicForm.name} error={clinicErrors.name} onChange={updateClinicField('name')} />
                  <Input label="Phone" required type="tel" inputMode="tel" placeholder="051 1234567 or 0300 1234567" value={clinicForm.phone} error={clinicErrors.phone} onChange={updateClinicField('phone')} />
                  <Input label="City" required value={clinicForm.city} error={clinicErrors.city} onChange={updateClinicField('city')} />
                  <Input label="Area / Sector" value={clinicForm.area} error={clinicErrors.area} onChange={updateClinicField('area')} />
                  <div className="sm:col-span-2">
                    <Input label="Full Address" required value={clinicForm.address} error={clinicErrors.address} onChange={updateClinicField('address')} />
                  </div>
                  <Input label="Email" type="email" placeholder="clinic@example.com" value={clinicForm.email} error={clinicErrors.email} onChange={updateClinicField('email')} />
                  <Input label="Website (optional)" type="url" placeholder="https://yourclinic.pk" helperText="The Contact button on your card opens this." value={clinicForm.website} error={clinicErrors.website} onChange={updateClinicField('website')} />
                </div>
              </SectionCard>

              <SectionCard
                icon={MapPin}
                title="Location on the map"
                hint="Click the map to move the pin. Owners use it for directions and “near me”."
                index={2}
                action={
                  <Button type="button" size="sm" variant="outline" onClick={useMyLocation} leftIcon={<LocateFixed className="h-4 w-4" />}>
                    Use my location
                  </Button>
                }
              >
                <div className="overflow-hidden rounded-2xl border border-line">
                  <RescueMap
                    selectable
                    showLegend={false}
                    heightClass="h-64"
                    zoom={14}
                    center={pinOk ? [Number(clinicForm.lat), Number(clinicForm.lng)] : [33.7215, 73.0551]}
                    selectedPin={pinOk ? { lat: Number(clinicForm.lat), lng: Number(clinicForm.lng) } : null}
                    onSelectLocation={({ lat, lng }) =>
                      setClinicForm((p) => ({ ...p, lat: lat.toFixed(6), lng: lng.toFixed(6) }))
                    }
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Input label="Latitude" inputMode="decimal" value={clinicForm.lat} error={clinicErrors.lat} onChange={updateClinicField('lat')} />
                  <Input label="Longitude" inputMode="decimal" value={clinicForm.lng} error={clinicErrors.lng} onChange={updateClinicField('lng')} />
                </div>
              </SectionCard>

              <SectionCard
                icon={Clock}
                title="Opening hours"
                hint={
                  clinicForm.isEmergency
                    ? 'Marked 24/7, so it always shows as open. These hours are still shown to owners.'
                    : clinicForm.hoursSaved
                    ? 'Owners can only book times inside these hours.'
                    : 'Not saved yet. Check them and press Save so owners can pick a time.'
                }
                index={3}
                action={
                  <Button type="button" size="sm" variant="outline" onClick={copyMondayToWeekdays} leftIcon={<Copy className="h-4 w-4" />}>
                    Copy Mon to Tue–Sat
                  </Button>
                }
              >
                <div className="space-y-2">
                  {clinicForm.timings.map((t) => (
                    <div
                      key={t.day}
                      className={`flex flex-wrap items-center gap-3 rounded-2xl border px-3 py-2.5 transition ${
                        t.isClosed ? 'border-dashed border-line bg-surface-2/40' : 'border-line bg-surface'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-12 items-center justify-center rounded-xl text-xs font-extrabold ${
                          t.isClosed ? 'bg-surface-2 text-ink-500' : 'bg-brand-50 text-brand-700'
                        }`}
                      >
                        {t.day}
                      </span>
                      <Switch
                        checked={!t.isClosed}
                        onChange={(open) => setTiming(t.day, 'isClosed', !open)}
                      />
                      {t.isClosed ? (
                        <span className="text-sm font-bold text-ink-500">Closed all day</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="time"
                            aria-label={`${t.day} opening time`}
                            value={t.open}
                            onChange={(e) => setTiming(t.day, 'open', e.target.value)}
                            className="rounded-xl border border-line bg-surface px-2.5 py-1.5 text-sm font-semibold focus:border-brand-500 focus:outline-none"
                          />
                          <span className="text-xs font-bold text-ink-500">to</span>
                          <input
                            type="time"
                            aria-label={`${t.day} closing time`}
                            value={t.close}
                            onChange={(e) => setTiming(t.day, 'close', e.target.value)}
                            className="rounded-xl border border-line bg-surface px-2.5 py-1.5 text-sm font-semibold focus:border-brand-500 focus:outline-none"
                          />
                          {t.close < t.open && (
                            <span className="text-[11px] font-bold text-ink-500">closes next day</span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {clinicErrors.timings && <p className="mt-2 text-xs font-semibold text-danger">{clinicErrors.timings}</p>}
              </SectionCard>

              <SectionCard icon={PawPrint} title="Services & pets" hint="Tap to turn each one on or off." index={4}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-line p-3">
                    <Switch
                      checked={clinicForm.isEmergency}
                      onChange={(v) => setClinicForm((p) => ({ ...p, isEmergency: v }))}
                      label="24/7 emergency care"
                      description="Always shown as open."
                    />
                  </div>
                  <div className="rounded-2xl border border-line p-3">
                    <Switch
                      checked={clinicForm.homeVisit}
                      onChange={(v) => setClinicForm((p) => ({ ...p, homeVisit: v }))}
                      label="Home visits"
                      description="A vet can come to the owner."
                    />
                  </div>
                </div>
                <p className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-wider text-ink-500">Services offered</p>
                <div className="flex flex-wrap gap-2">
                  {SERVICE_OPTIONS.map((srv) => (
                    <ToggleChip key={srv} active={clinicForm.services.includes(srv)} onClick={() => toggleArrayField('services', srv)}>
                      {srv.replace('-', ' ')}
                    </ToggleChip>
                  ))}
                </div>
                <p className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-wider text-ink-500">Pets treated</p>
                <div className="flex flex-wrap gap-2">
                  {PET_SPECIES_OPTIONS.map((sp) => (
                    <ToggleChip key={sp} active={clinicForm.petTypesTreated.includes(sp)} onClick={() => toggleArrayField('petTypesTreated', sp)}>
                      {sp}
                    </ToggleChip>
                  ))}
                </div>
                {clinicErrors.petTypesTreated && (
                  <p className="mt-2 text-xs font-semibold text-danger">{clinicErrors.petTypesTreated}</p>
                )}
              </SectionCard>

              <SectionCard
                icon={Stethoscope}
                title={`Doctors (${clinicForm.doctors.length})`}
                hint="Owners can ask for a doctor by name when booking."
                index={5}
                action={
                  <Button type="button" size="sm" variant="outline" onClick={handleAddDoctor} leftIcon={<Plus className="h-4 w-4" />}>
                    Add doctor
                  </Button>
                }
              >
                {clinicForm.doctors.length === 0 ? (
                  <button
                    type="button"
                    onClick={handleAddDoctor}
                    className="flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-line py-8 text-sm font-bold text-ink-500 transition hover:border-brand-300 hover:text-brand-700"
                  >
                    <Plus className="h-5 w-5" /> Add your first doctor
                  </button>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    <AnimatePresence initial={false}>
                      {clinicForm.doctors.map((doc, idx) => (
                        <motion.div
                          key={idx}
                          layout
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="space-y-2 rounded-2xl border border-line bg-surface-2/30 p-3"
                        >
                          <div className="flex items-center gap-3">
                            <Avatar name={doc.name || 'Doctor'} size="md" />
                            <div className="min-w-0 flex-1">
                              <Input placeholder="Doctor name" aria-label="Doctor name" value={doc.name} onChange={(e) => handleDoctorChange(idx, 'name', e.target.value)} />
                            </div>
                            <button
                              type="button"
                              aria-label="Remove doctor"
                              onClick={() => handleRemoveDoctor(idx)}
                              className="rounded-xl p-2 text-ink-500 transition hover:bg-danger-50 hover:text-danger"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <Input placeholder="Specialization" aria-label="Specialization" error={clinicErrors[`doctor-${idx}`]} value={doc.specialization} onChange={(e) => handleDoctorChange(idx, 'specialization', e.target.value)} />
                          <div className="grid grid-cols-2 gap-2">
                            <Input placeholder="Qualification" aria-label="Qualification" value={doc.qualification} onChange={(e) => handleDoctorChange(idx, 'qualification', e.target.value)} />
                            <Input placeholder="Availability" aria-label="Availability" value={doc.availability} onChange={(e) => handleDoctorChange(idx, 'availability', e.target.value)} />
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </SectionCard>

              {/* Save bar at the end of the form */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm">
                <span className={`inline-flex items-center gap-2 text-xs font-bold ${isDirty ? 'text-ink-900' : 'text-ink-500'}`}>
                  <span className={`h-2 w-2 rounded-full ${isDirty ? 'animate-pulse bg-accent-500' : 'bg-brand-500'}`} />
                  {isDirty ? 'You have unsaved changes' : selectedClinicId && !clinicForm.hoursSaved ? 'Opening hours not saved yet' : selectedClinicId ? 'All changes saved' : 'Fill in the details, then add the clinic'}
                </span>
                <div className="flex gap-2">
                  {isDirty && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => (selectedClinicId ? handleSelectClinic(selectedClinicId) : handleNewClinic())}
                      leftIcon={<RotateCcw className="h-4 w-4" />}
                    >
                      Undo
                    </Button>
                  )}
                  <Button type="submit" size="sm" loading={savingClinic} disabled={!isDirty && Boolean(selectedClinicId) && clinicForm.hoursSaved} leftIcon={<Save className="h-4 w-4" />}>
                    {savingClinic ? 'Saving…' : selectedClinicId ? 'Save changes' : 'Add clinic'}
                  </Button>
                </div>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <ClinicPickerModal
        isOpen={pickerFor === 'appointments'}
        onClose={() => setPickerFor('')}
        title="Show visits for"
        clinics={clinics}
        selectedId={apptClinic}
        onPick={setApptClinic}
        counts={apptCounts}
        allowAll
      />
      <ClinicPickerModal
        isOpen={pickerFor === 'clinic'}
        onClose={() => setPickerFor('')}
        title="Choose a clinic to edit"
        clinics={clinics}
        selectedId={selectedClinicId}
        onPick={handleSelectClinic}
        counts={apptCounts}
      />
    </PageTransition>
  );
};

export default VetConsolePage;

