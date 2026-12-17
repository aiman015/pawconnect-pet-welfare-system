import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Backpack,
  Check,
  Copy,
  FileText,
  HeartPulse,
  RotateCcw,
  Truck,
  LocateFixed,
  MapPin,
  Phone,
  Stethoscope,
  Package,
  Printer,
  Share2,
  Siren,
  WifiOff,
} from 'lucide-react';
import api from '../api/axios';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import ClinicCard from '../components/vets/ClinicCard';
import ContactActions from '../components/common/ContactActions';
import PhoneNumberButton from '../components/common/PhoneNumberButton';
import ClinicMap, { PAKISTAN_CENTER, PAKISTAN_ZOOM } from '../components/vets/ClinicMap';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Select,
  SkeletonCard,
} from '../components/ui';
import {
  EMERGENCY_CHECKLISTS,
  FALLBACK_EMERGENCY_CLINICS,
  FALLBACK_EMERGENCY_HELPLINES,
  SUPPLIES_BY_SPECIES,
} from '../data/emergencyData';
import { useAuth } from '../hooks/useAuth';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { formatDate } from '../utils/formatters';
import { cn } from '../utils/cn';

// Used until the real city list arrives from the server.
const DEFAULT_CITIES = ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Multan', 'Faisalabad'];

// FR-EMG-02: default the list to the user's registered city
const normalizeCity = (city, knownCities = DEFAULT_CITIES) => {
  const trimmed = String(city || '').trim();
  if (!trimmed) return 'all';
  const known = knownCities.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  return known || trimmed;
};

// Photo, icon and photo focus point for each checklist card.
const CHECKLIST_LOOK = {
  firstAid: { icon: HeartPulse, image: IMAGES.INJURED_DOG, pos: '50% 55%', short: 'First aid' },
  transport: { icon: Truck, image: IMAGES.SHELTER, pos: '50% 60%', short: 'Safe transport' },
  evacuation: { icon: Backpack, image: IMAGES.PETS_AT_HOME, pos: '50% 45%', short: 'Evacuation' },
  documents: { icon: FileText, image: IMAGES.VET_PUPPY, pos: '50% 40%', short: 'Documents' },
};

// Progress ring. `light` = white ring for dark photo backgrounds.
const ChecklistRing = ({ done, total, size = 48, light = true }) => {
  const r = 18;
  const c = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke={light ? 'rgba(255,255,255,0.3)' : 'rgba(31,111,92,0.15)'} strokeWidth="4" />
        <motion.circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={light ? '#ffffff' : '#1f6f5c'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={false}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </svg>
      <span
        className={cn(
          'absolute inset-0 flex items-center justify-center font-extrabold',
          light ? 'text-white' : 'text-brand-700',
          size > 60 ? 'text-lg' : 'text-[11px]'
        )}
      >
        {size > 60 ? `${Math.round(pct * 100)}%` : `${done}/${total}`}
      </span>
    </div>
  );
};

// One interactive board: photo tabs for the 4 lists, a big panel of tappable tiles.
const ChecklistBoard = ({ checkedMap, onToggle, onReset, onMarkAll, totals }) => {
  const entries = Object.entries(EMERGENCY_CHECKLISTS);
  const [active, setActive] = useState(entries[0]?.[0]);
  const group = EMERGENCY_CHECKLISTS[active];
  const look = CHECKLIST_LOOK[active] || CHECKLIST_LOOK.firstAid;
  const Icon = look.icon;
  const doneOf = (key) =>
    EMERGENCY_CHECKLISTS[key].items.filter((_, idx) => checkedMap[`${key}:${idx}`]).length;
  const done = doneOf(active);
  const complete = done === group.items.length;
  const activeIdx = entries.findIndex(([k]) => k === active);
  const nextKey = entries[(activeIdx + 1) % entries.length][0];
  const overallPct = totals.total ? Math.round((totals.done / totals.total) * 100) : 0;
  const mood =
    overallPct === 100
      ? 'Fully prepared. Great job!'
      : overallPct >= 60
      ? 'Almost there, keep going.'
      : overallPct > 0
      ? 'Good start. Finish one list at a time.'
      : 'Start with first aid: it takes two minutes.';

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
      {/* Header with overall ring */}
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink-900">Preparedness &amp; First-Aid Checklists</h2>
          <p className="mt-1 text-sm text-ink-500">Pick a list, tap each tile when it&apos;s ready. Saved on this device.</p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-sm">
          <ChecklistRing done={totals.done} total={totals.total} size={64} light={false} />
          <div>
            <p className="text-sm font-extrabold text-ink-900">
              {totals.done} of {totals.total} ready
            </p>
            <p className="text-xs text-ink-500">{mood}</p>
          </div>
        </div>
      </div>

      {/* Photo tabs */}
      <div className="grid grid-cols-2 gap-3 px-5 pb-2 sm:px-6 lg:grid-cols-4">
        {entries.map(([key, g]) => {
          const lk = CHECKLIST_LOOK[key] || CHECKLIST_LOOK.firstAid;
          const TabIcon = lk.icon;
          const d = doneOf(key);
          const on = key === active;
          const full = d === g.items.length;
          return (
            <motion.button
              key={key}
              type="button"
              onClick={() => setActive(key)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              className={cn(
                'group relative h-28 overflow-hidden rounded-2xl text-left transition-shadow',
                on ? 'shadow-soft-lg ring-4 ring-brand-500/60' : 'opacity-80 hover:opacity-100'
              )}
            >
              <img
                src={lk.image}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                style={{ objectPosition: lk.pos }}
              />
              <div className={cn('absolute inset-0 bg-gradient-to-t', on ? 'from-brand-900/95 via-brand-900/60 to-brand-900/10' : 'from-ink-900/85 via-ink-900/45 to-transparent')} />
              <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-extrabold">
                    <TabIcon className="h-4 w-4" /> {lk.short}
                  </span>
                  {full ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-brand-600">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-white/85">
                      {d}/{g.items.length}
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/25">
                  <motion.div
                    className="h-full rounded-full bg-white"
                    initial={false}
                    animate={{ width: `${(d / g.items.length) * 100}%` }}
                  />
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Active list */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
          className="p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-sm">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-xl font-bold text-ink-900">{group.title.replace(/ Checklist$/, '')}</h3>
                <p className="text-xs font-semibold text-ink-500">
                  {complete ? 'All done, you are ready' : `${group.items.length - done} left to check`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {!complete && (
                <Button size="sm" variant="outline" onClick={() => onMarkAll(active)} leftIcon={<Check className="h-4 w-4" />}>
                  Mark all
                </Button>
              )}
              {done > 0 && (
                <Button size="sm" variant="ghost" onClick={() => onReset(active)} leftIcon={<RotateCcw className="h-4 w-4" />}>
                  Reset
                </Button>
              )}
            </div>
          </div>

          <AnimatePresence>
            {complete && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, height: 0 }}
                animate={{ opacity: 1, scale: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-500 px-4 py-3 text-white">
                  <span className="flex items-center gap-2 text-sm font-extrabold">
                    <motion.span animate={{ rotate: [0, -15, 15, 0], scale: [1, 1.3, 1] }} transition={{ duration: 0.6 }}>
                      🎉
                    </motion.span>
                    {look.short} list complete!
                  </span>
                  <button
                    type="button"
                    onClick={() => setActive(nextKey)}
                    className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-brand-700 transition hover:scale-105"
                  >
                    Next list →
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid gap-3 sm:grid-cols-2">
            {group.items.map((item, idx) => {
              const checked = Boolean(checkedMap[`${active}:${idx}`]);
              return (
                <motion.button
                  key={item}
                  type="button"
                  onClick={() => onToggle(active, idx)}
                  aria-pressed={checked}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  whileTap={{ scale: 0.97 }}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-colors',
                    // Odd count: the last tile takes the full row, so no empty gap.
                    group.items.length % 2 === 1 && idx === group.items.length - 1 && 'sm:col-span-2',
                    checked
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-line bg-surface hover:border-brand-300 hover:shadow-sm'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold transition-colors',
                      checked ? 'bg-brand-500 text-white' : 'bg-surface-2 text-ink-700'
                    )}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {checked ? (
                        <motion.span
                          key="tick"
                          initial={{ scale: 0, rotate: -90 }}
                          animate={{ scale: 1, rotate: 0 }}
                          exit={{ scale: 0 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                        >
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </motion.span>
                      ) : (
                        <motion.span key="num" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                          {idx + 1}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <span
                    className={cn(
                      'text-sm leading-snug',
                      checked ? 'font-semibold text-brand-700' : 'font-semibold text-ink-900'
                    )}
                  >
                    {item}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const EmergencyPage = () => {
  const { isAuthenticated, user } = useAuth();

  const [clinics, setClinics] = useState([]);
  const [mapClinics, setMapClinics] = useState([]);
  const [knownCities, setKnownCities] = useState(DEFAULT_CITIES);
  const [helplines, setHelplines] = useState(FALLBACK_EMERGENCY_HELPLINES);
  const [pets, setPets] = useState([]);
  // Pet id, or "case:<id>" for one of a rescuer's own rescue cases.
  const [selectedPetId, setSelectedPetId] = useState('');
  const [rescueCases, setRescueCases] = useState([]);
  const [cityFallback, setCityFallback] = useState(() => normalizeCity(user?.city));
  const [noClinicCity, setNoClinicCity] = useState('');
  const requestIdRef = useRef(0);

  const [userLocation, setUserLocation] = useState(null);
  const [geoStatus, setGeoStatus] = useState('idle'); // idle | locating | granted | denied
  const [loadingClinics, setLoadingClinics] = useState(true);
  const [offlineFallback, setOfflineFallback] = useState(false);

  const [checkedMap, setCheckedMap] = useLocalStorage(
    'pawconnect_emergency_checklists',
    {}
  );

  const fetchEmergencyClinics = useCallback(
    async (coords = null, cityFilter = 'all') => {
      // Only the newest request may update the list (GPS can finish later)
      const requestId = ++requestIdRef.current;
      const isLatest = () => requestId === requestIdRef.current;
      setLoadingClinics(true);
      setNoClinicCity('');
      const params = {
        emergency: 'true',
        limit: 6,
        sort: coords ? 'nearest' : 'rating',
      };
      if (coords) {
        params.lat = coords.lat;
        params.lng = coords.lng;
        params.radius = 'all';
      }
      try {
        let list = [];
        let pins = [];
        if (cityFilter !== 'all') {
          const res = await api.get('/clinics', {
            params: { ...params, city: cityFilter },
          });
          list = res.data?.data?.clinics || [];
          pins = res.data?.data?.mapClinics || list;
        }
        // FR-EMG-02: no emergency clinic in the selected city -> show other areas
        if (cityFilter === 'all' || list.length === 0) {
          const res = await api.get('/clinics', { params });
          list = res.data?.data?.clinics || [];
          pins = res.data?.data?.mapClinics || list;
          if (!isLatest()) return;
          if (cityFilter !== 'all') setNoClinicCity(cityFilter);
        }
        // On the map, a chosen city shows all of its vets (24/7 in red,
        // regular clinics in green) so the nearest help there is visible.
        if (cityFilter !== 'all') {
          const cityParams = { city: cityFilter, limit: 50 };
          if (coords) {
            cityParams.lat = coords.lat;
            cityParams.lng = coords.lng;
            cityParams.radius = 'all';
          }
          const cityRes = await api.get('/clinics', { params: cityParams });
          const cityPins = cityRes.data?.data?.mapClinics || cityRes.data?.data?.clinics || [];
          if (cityPins.length > 0) pins = cityPins;
        }
        if (!isLatest()) return;
        setClinics(list);
        setMapClinics(pins);
        setOfflineFallback(false);
      } catch {
        if (!isLatest()) return;
        setOfflineFallback(true);
        let filtered =
          cityFilter === 'all'
            ? FALLBACK_EMERGENCY_CLINICS
            : FALLBACK_EMERGENCY_CLINICS.filter(
                (c) => c.city.toLowerCase() === cityFilter.toLowerCase()
              );
        if (cityFilter !== 'all' && filtered.length === 0) {
          setNoClinicCity(cityFilter);
          filtered = FALLBACK_EMERGENCY_CLINICS;
        }
        setClinics(filtered);
        setMapClinics(filtered);
      } finally {
        if (isLatest()) setLoadingClinics(false);
      }
    },
    []
  );

  // Cities that really have listed clinics (FR-EMG-02 city list)
  useEffect(() => {
    api
      .get('/clinics/filters')
      .then((res) => {
        const cities = (res.data?.data?.cities || []).map((c) => c.name);
        if (cities.length > 0) setKnownCities(cities);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .get('/emergency/contacts')
      .then((res) => {
        const list = res.data?.data?.contacts;
        // Only lines confirmed as WhatsApp numbers are listed here.
        const whatsappLines = Array.isArray(list)
          ? list.filter((line) => line?.whatsapp === true && line?.phone)
          : [];
        if (whatsappLines.length > 0) setHelplines(whatsappLines);
      })
      .catch(() => {
        // Keep FALLBACK_EMERGENCY_HELPLINES
      });

    if (isAuthenticated) {
      api
        .get('/pets')
        .then((res) => {
          const list = res.data?.data?.pets || [];
          setPets(list);
          if (list[0]?._id) setSelectedPetId((cur) => cur || list[0]._id);
        })
        .catch(() => {});
    }
    // Rescuers usually bring a stray, not their own pet: offer their open cases too.
    if (isAuthenticated && user?.role === 'rescuer') {
      api
        .get('/rescues', { params: { assignedToMe: 'true', status: 'open', limit: 20 } })
        .then((res) => {
          const list = res.data?.data?.rescues || [];
          setRescueCases(list);
          if (list[0]?._id) setSelectedPetId((cur) => cur || `case:${list[0]._id}`);
        })
        .catch(() => {});
    }
  }, [isAuthenticated, user?.role]);

  const requestLocation = useCallback(() => {
    // Show clinics immediately; GPS only re-sorts them by distance when it arrives
    fetchEmergencyClinics(null, cityFallback);
    if (!navigator.geolocation) {
      setGeoStatus('denied');
      return;
    }
    setGeoStatus('locating');
    // If the browser is still waiting on the location prompt, stop saying "Checking…".
    setTimeout(() => setGeoStatus((st) => (st === 'locating' ? 'denied' : st)), 8000);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserLocation(coords);
        setGeoStatus('granted');
        fetchEmergencyClinics(coords, cityFallback);
      },
      () => {
        setGeoStatus('denied');
      },
      { timeout: 5000, maximumAge: 300000, enableHighAccuracy: false }
    );
  }, [cityFallback, fetchEmergencyClinics]);

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  const selectedPet = useMemo(
    () => pets.find((p) => p._id === selectedPetId) || null,
    [pets, selectedPetId]
  );

  const selectedCase = useMemo(
    () =>
      selectedPetId.startsWith('case:')
        ? rescueCases.find((r) => `case:${r._id}` === selectedPetId) || null
        : null,
    [rescueCases, selectedPetId]
  );

  const suppliesSpecies =
    selectedPet?.species || String(selectedCase?.animalType || '').toLowerCase() || 'dog';
  const suppliesList =
    SUPPLIES_BY_SPECIES[suppliesSpecies] || SUPPLIES_BY_SPECIES.other;

  // "Street, City" without repeating the city when the address already has it.
  const caseAddress = (rc) => {
    const address = rc?.location?.address || '';
    const city = rc?.location?.city || '';
    if (!address) return city;
    if (!city || address.toLowerCase().includes(city.toLowerCase())) return address;
    return `${address}, ${city}`;
  };

  const buildCaseSummaryText = (rc) =>
    [
      'PAWCONNECT RESCUE CASE EMERGENCY SUMMARY',
      `Animal: ${rc.animalType || 'Unknown'} (${String(rc.condition || 'unknown').replace(/-/g, ' ')})`,
      `Urgency: ${rc.urgency || 'unknown'} | Status: ${String(rc.status || '').replace(/-/g, ' ')}`,
      `Found at: ${caseAddress(rc) || 'Not recorded'}`,
      `Reported: ${rc.createdAt ? formatDate(rc.createdAt) : 'Unknown'}`,
      `What was seen: ${rc.description || 'No description'}`,
      `Reported by: ${rc.reporterContact?.name || 'N/A'} (${rc.reporterContact?.phone || 'N/A'})`,
      `Rescuer: ${user?.name || 'N/A'}${user?.phone ? ` (${user.phone})` : ''}`,
      `Case link: ${window.location.origin}/rescue/${rc._id}`,
    ].join('\n');

  const buildSummaryText = () => {
    if (selectedCase) return buildCaseSummaryText(selectedCase);
    if (!selectedPet) {
      return 'PawConnect Emergency Summary: Please contact a 24/7 veterinarian immediately.';
    }
    return [
      `PAWCONNECT EMERGENCY PET MEDICAL SUMMARY`,
      `Pet: ${selectedPet.name} (${selectedPet.species}, ${selectedPet.breed || 'Companion'})`,
      `Age: ${selectedPet.age || 'Unknown'} | Weight: ${
        selectedPet.weight?.value
          ? `${selectedPet.weight.value} ${selectedPet.weight.unit || 'kg'}`
          : 'Not recorded'
      }`,
      `Vaccination Status: ${selectedPet.vaccinationStatus || 'unknown'}`,
      `Allergies: ${
        selectedPet.allergies?.length
          ? selectedPet.allergies.join(', ')
          : 'None recorded'
      }`,
      `Medical Conditions: ${
        selectedPet.medicalConditions?.length
          ? selectedPet.medicalConditions.join(', ')
          : 'None recorded'
      }`,
      `Special Care: ${selectedPet.specialCare || 'None'}`,
      `Owner Contact: ${selectedPet.ownerContact?.name || 'N/A'} (${
        selectedPet.ownerContact?.phone || 'N/A'
      })`,
      `Emergency Contact: ${selectedPet.emergencyContact?.name || 'N/A'} (${
        selectedPet.emergencyContact?.phone || 'N/A'
      })`,
    ].join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      toast.success('Emergency summary copied to clipboard!');
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  const handleShareSummary = async () => {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Emergency Info: ${
            selectedPet?.name || (selectedCase ? `${selectedCase.animalType} rescue` : 'Pet')
          }`,
          text,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await handleCopySummary();
  };

  const toggleChecklistItem = (groupKey, idx) => {
    const key = `${groupKey}:${idx}`;
    setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const markAllChecklist = (groupKey) => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      EMERGENCY_CHECKLISTS[groupKey].items.forEach((_, idx) => {
        next[`${groupKey}:${idx}`] = true;
      });
      return next;
    });
  };

  const resetChecklist = (groupKey) => {
    setCheckedMap((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith(`${groupKey}:`)))
    );
  };

  const checklistTotals = Object.entries(EMERGENCY_CHECKLISTS).reduce(
    (acc, [groupKey, group]) => {
      acc.total += group.items.length;
      acc.done += group.items.filter((_, idx) => checkedMap[`${groupKey}:${idx}`]).length;
      return acc;
    },
    { done: 0, total: 0 }
  );

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Urgent Header Banner */}
      <div className="overflow-hidden relative rounded-3xl border-2 border-danger/30 bg-gradient-to-r from-danger-50 via-ivory to-warmth-50 p-4 sm:p-8 shadow-soft">
        {/* photo */}
        <img
          src={IMAGES.VET_HOSPITAL_ALT}
          alt=""
          aria-hidden="true"
          draggable="false"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] object-cover md:block"
          style={{ objectPosition: '50% 30%', maskImage: 'linear-gradient(90deg, transparent 0%, #000 55%)', WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 55%)' }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-2">
            <Badge variant="danger" dot>
              <Siren className="h-3.5 w-3.5" /> Emergency Pet Assistance
            </Badge>
            <h1 className="font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">
              24/7 Pet Emergency Center
            </h1>
            <p className="max-w-2xl text-sm text-ink-700">
              Quick-dial emergency veterinary hospitals, national rescue lines,
              printable pet medical summaries, and first-aid checklists.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <PhoneNumberButton
              phone="1122"
              label="Call Rescue 1122"
              variant="danger"
              size="lg"
              showWhatsApp={false}
            />
            <Link to="/rescue/report">
              <Button variant="outline" size="lg">
                Report Stray Rescue
              </Button>
            </Link>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="relative z-10 mt-5 flex items-start gap-3 rounded-2xl border border-accent-500/60 bg-accent-50 p-3.5 text-xs leading-relaxed text-ink-900 shadow-soft-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <p>
            <strong>Medical Disclaimer:</strong> This emergency page provides
            preparedness and triage guidance only and is{' '}
            <strong>not a substitute for a veterinarian</strong>. In life-threatening
            situations, call or transport your pet to an emergency veterinary
            hospital immediately.
          </p>
        </div>
      </div>

      {/* Nearest 24/7 Emergency Clinics: list and map side by side */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 rounded-3xl border border-line bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger-50 text-danger">
              <Siren className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-900">
                Nearest 24/7 Emergency Clinics
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-700">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    geoStatus === 'granted' ? 'bg-brand-500' : geoStatus === 'locating' ? 'animate-pulse bg-accent-500' : 'bg-ink-500/40'
                  )}
                />
                {geoStatus === 'granted'
                  ? 'Sorted by distance from your location.'
                  : geoStatus === 'locating'
                  ? 'Finding your location… showing 24/7 clinics meanwhile.'
                  : cityFallback === 'all'
                  ? 'Location is off, so the top-rated 24/7 clinics are shown. Pick your city to narrow it down.'
                  : `Location is off, so 24/7 clinics in ${cityFallback} are shown.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {offlineFallback && (
              <Badge variant="accent" size="sm">
                <WifiOff className="h-3 w-3" /> Offline Fallback Data
              </Badge>
            )}
            <Select
              aria-label="City"
              value={cityFallback}
              onChange={(e) => {
                setCityFallback(e.target.value);
                fetchEmergencyClinics(userLocation, e.target.value);
              }}
              wrapperClassName="w-44"
              options={[
                { value: 'all', label: 'All Cities' },
                ...knownCities.map((c) => ({ value: c, label: c })),
                ...(cityFallback !== 'all' && !knownCities.includes(cityFallback)
                  ? [{ value: cityFallback, label: cityFallback }]
                  : []),
              ]}
            />
            <Button
              variant="outline"
              size="sm"
              loading={geoStatus === 'locating'}
              onClick={requestLocation}
              leftIcon={<LocateFixed className="h-4 w-4 text-brand-500" />}
            >
              {geoStatus === 'granted' ? 'Refresh GPS' : 'Use my location'}
            </Button>
          </div>
        </div>

        {!loadingClinics && noClinicCity && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-accent-500/40 bg-accent-50 p-3.5 text-sm text-ink-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" />
            <span>
              No emergency clinic found in <strong>{noClinicCity}</strong>. Showing
              emergency clinics in other areas.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Clinic list */}
          <div className="flex min-w-0 flex-col gap-3 lg:col-span-5">
            {loadingClinics ? (
              [1, 2, 3].map((i) => <SkeletonCard key={i} />)
            ) : clinics.length === 0 ? (
              <Card padding="p-5" className="text-center text-sm text-ink-700">
                No emergency clinics are available right now. Please call one of the
                emergency numbers below.
              </Card>
            ) : (
              <AnimatePresence initial={false}>
                {clinics.map((clinic, i) => (
                  <motion.div
                    key={clinic._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <ClinicCard clinic={clinic} variant="emergency" />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}

            {/* Always-there backup help, so the list never looks empty */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-danger to-warmth-600 p-5 text-white shadow-soft-lg">
              <Siren className="absolute -right-4 -top-4 h-28 w-28 text-white/10" />
              <p className="relative text-[11px] font-extrabold uppercase tracking-wider text-white/80">
                Can&apos;t get through?
              </p>
              <p className="relative mt-1 font-display text-xl font-bold text-white">
                Call Rescue 1122 for urgent help moving an injured animal.
              </p>
              <div className="relative mt-4 flex flex-wrap gap-2">
                <a
                  href="tel:1122"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-extrabold text-danger shadow-sm transition hover:bg-white/90"
                >
                  <Phone className="h-4 w-4" /> Call 1122
                </a>
                <Link
                  to="/vets"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/50 bg-white/10 px-3.5 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  <Stethoscope className="h-4 w-4" /> All vet clinics
                </Link>
              </div>
            </div>
            {/* Quick tips: grows to fill the column next to the map */}
            <div className="flex flex-1 flex-col rounded-3xl border border-line bg-surface p-5 shadow-sm">
              <p className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
                <HeartPulse className="h-5 w-5 text-danger" /> On the way to the clinic
              </p>
              <ol className="mt-3 flex flex-1 flex-col justify-around gap-3">
                {[
                  ['Call ahead', 'Tell the clinic what happened so the team is ready when you arrive.'],
                  ['Keep the pet still', 'Use a carrier, board or blanket. Don’t let them walk on an injured leg.'],
                  ['Stop bleeding', 'Press clean gauze or cloth firmly on the wound. Don’t remove it to check.'],
                  ['No food, water or human medicine', 'Some common pain pills are poisonous to dogs and cats.'],
                ].map(([title, text], i) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger-50 text-xs font-extrabold text-danger">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-ink-900">{title}</span>
                      <span className="block text-xs text-ink-700">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Map */}
          <div className="min-w-0 lg:col-span-7">
            <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <h3 className="flex items-center gap-1.5 font-display text-lg font-bold text-ink-900">
                    <MapPin className="h-4 w-4 text-danger" /> Emergency Clinics Map
                  </h3>
                  <p className="text-xs text-ink-700">
                    {cityFallback === 'all'
                      ? 'Red pins are 24/7 emergency clinics.'
                      : `All vets in ${cityFallback}: red pins are open 24/7, green pins are regular clinics.`}
                  </p>
                </div>
                <Badge variant="subtle" size="sm">
                  {mapClinics.length} on map
                </Badge>
              </div>
              <div className="flex-1">
              <ClinicMap
                clinics={mapClinics}
                userLocation={userLocation}
                center={PAKISTAN_CENTER}
                zoom={PAKISTAN_ZOOM}
                fitToClinics
                focusKey={`${cityFallback}|${mapClinics.map((c) => c._id).join(',')}`}
                fitIncludesUser={cityFallback === 'all'}
                heightClass="h-[380px] lg:h-full lg:min-h-[520px]"
              />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Helplines + Pet Medical Summary */}
      <div className="space-y-6">
        {/* National & Local Helplines */}
        <Card>
          <CardHeader>
            <div>
              <Badge variant="success" size="sm" className="mb-1.5">
                On WhatsApp
              </Badge>
              <h2 className="font-display text-xl font-bold text-ink-900">
                National &amp; Local Emergency Numbers
              </h2>
              <p className="mt-1 text-xs text-ink-500">
                Only numbers each organisation lists as WhatsApp lines. Send your
                location and a photo of the animal. For a life-threatening
                emergency, call Rescue 1122.
              </p>
            </div>
          </CardHeader>
          <CardBody className="grid gap-3 md:grid-cols-2">
            {helplines.map((line) => (
              <div
                key={line.name}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-ink-700/10 bg-surface-2/50 p-4 transition hover:border-brand-300 hover:shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-extrabold text-ink-900">
                      {line.name}
                    </p>
                    <Badge variant="subtle" size="sm">
                      {line.city}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-700">{line.description}</p>
                  <p className="mt-1 text-[11px] font-bold text-success-700">
                    Hours: {line.availability}
                  </p>
                </div>
                <PhoneNumberButton
                  phone={line.phone}
                  className="shrink-0"
                  showWhatsApp
                  whatsappMessage="Hello, I need help with an animal emergency. I will share my location and a photo. (PawConnect)"
                />
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Pet Medical Summary Card */}
        <Card variant="subtle">
          <div className="flex flex-col gap-3 px-4 pt-5 sm:px-6 sm:pt-6 2xl:flex-row 2xl:items-end 2xl:justify-between">
            <div className="min-w-0">
              <Badge variant="success" size="sm" className="mb-1.5">
                ER Ready Card
              </Badge>
              <h2 className="font-display text-lg font-bold leading-tight text-ink-900 sm:text-xl">
                {selectedCase ? 'Rescue Case Emergency Summary' : 'Pet Emergency Medical Summary'}
              </h2>
            </div>
            {pets.length + rescueCases.length > 0 && (
              <Select
                aria-label="Choose pet or rescue case"
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
                wrapperClassName="w-full sm:max-w-xs 2xl:w-56 2xl:shrink-0"
                options={[
                  ...pets.map((p) => ({
                    value: p._id,
                    label: `${p.name} (${p.species})`,
                  })),
                  ...rescueCases.map((r) => ({
                    value: `case:${r._id}`,
                    label: `Rescue: ${String(r.animalType || 'animal').replace(/^./, (c) => c.toUpperCase())} · ${
                      r.location?.city || 'case'
                    }`,
                  })),
                ]}
              />
            )}
          </div>

          <CardBody className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
            {!isAuthenticated ? (
              <div className="rounded-2xl border border-ink-700/10 bg-ivory p-5 text-center">
                <p className="text-sm text-ink-700">
                  Sign in to pull your pet&apos;s saved allergies, vaccinations,
                  medical conditions, and emergency contacts automatically.
                </p>
                <Link to="/login" className="mt-3 inline-block">
                  <Button size="sm">Sign In to Load Pet Card</Button>
                </Link>
              </div>
            ) : selectedCase ? (
              <div className="space-y-4 rounded-2xl border border-ink-700/10 bg-ivory p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/10 pb-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-display text-2xl font-bold capitalize text-ink-900">
                      {selectedCase.animalType} · {String(selectedCase.condition || '').replace(/-/g, ' ')}
                    </h3>
                    <p className="text-xs font-bold capitalize text-ink-700">
                      Status: {String(selectedCase.status || '').replace(/-/g, ' ')}
                      {selectedCase.createdAt && ` · reported ${formatDate(selectedCase.createdAt)}`}
                    </p>
                  </div>
                  <Badge
                    variant={selectedCase.urgency === 'critical' || selectedCase.urgency === 'high' ? 'danger' : 'brand'}
                    className="capitalize"
                  >
                    Urgency: {selectedCase.urgency || 'unknown'}
                  </Badge>
                </div>

                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-xl bg-danger-50/70 p-3">
                    <p className="font-extrabold text-danger">What was seen</p>
                    <p className="mt-1 font-semibold text-ink-900">
                      {selectedCase.description || 'No description'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-accent-50 p-3">
                    <p className="font-extrabold text-ink-900">Found at</p>
                    <p className="mt-1 font-semibold text-ink-700">
                      {caseAddress(selectedCase) || 'Not recorded'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-ink-700/10 p-3 text-xs">
                  <p className="font-extrabold text-ink-700">Reported by</p>
                  <p className="mt-1 font-bold text-ink-900">
                    {selectedCase.reporterContact?.name || 'Not given'}
                  </p>
                  {selectedCase.reporterContact?.phone ? (
                    <PhoneNumberButton
                      className="mt-1.5"
                      phone={selectedCase.reporterContact.phone}
                      whatsappMessage={`Hi, I'm the PawConnect rescuer for the ${selectedCase.animalType} you reported.`}
                    />
                  ) : (
                    <p className="mt-1 text-ink-700">No phone given</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1 print:hidden">
                  <Link to={`/rescue/${selectedCase._id}`}>
                    <Button size="sm" variant="outline">Open Case Timeline</Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCopySummary}
                    leftIcon={<Copy className="h-3.5 w-3.5" />}
                  >
                    Copy Summary
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleShareSummary}
                    leftIcon={<Share2 className="h-3.5 w-3.5" />}
                  >
                    Share with Vet
                  </Button>
                </div>
              </div>
            ) : !selectedPet ? (
              <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-ink-700/10 bg-ivory sm:flex-row">
                <div className="relative h-40 shrink-0 sm:h-auto sm:w-2/5">
                  <img src={IMAGES.VET_PUPPY} alt="" className="absolute inset-0 h-full w-full object-cover" />
                </div>
                <div className="flex flex-col justify-center gap-2 p-5">
                  <FileText className="h-6 w-6 text-brand-500" />
                  <p className="font-display text-lg font-bold text-ink-900">Make an emergency card in one tap</p>
                  <p className="text-sm text-ink-700">
                    Add a pet profile and this card fills itself with allergies, vaccines, conditions and
                    emergency contacts, ready to print or send to the vet.
                  </p>
                  <Link to="/pets" className="mt-1">
                    <Button size="sm">Add Pet Profile</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4 rounded-2xl border border-ink-700/10 bg-ivory p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/10 pb-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-display text-2xl font-bold text-ink-900">
                      {selectedPet.name}
                    </h3>
                    <p className="text-xs font-bold capitalize text-ink-700">
                      {selectedPet.species} · {selectedPet.breed || 'Companion'} ·{' '}
                      {selectedPet.age || 'Age unset'} ·{' '}
                      {selectedPet.weight?.value
                        ? `${selectedPet.weight.value} ${selectedPet.weight.unit || 'kg'}`
                        : 'Weight unset'}
                    </p>
                  </div>
                  <Badge variant="brand" className="capitalize">
                    Vaccines: {String(selectedPet.vaccinationStatus || 'unknown').replace('_', ' ')}
                  </Badge>
                </div>

                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-xl bg-danger-50/70 p-3">
                    <p className="font-extrabold text-danger">Allergies</p>
                    <p className="mt-1 font-semibold text-ink-900">
                      {selectedPet.allergies?.length
                        ? selectedPet.allergies.join(', ')
                        : 'None recorded'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-accent-50 p-3">
                    <p className="font-extrabold text-ink-900">
                      Medical Conditions
                    </p>
                    <p className="mt-1 font-semibold text-ink-700">
                      {selectedPet.medicalConditions?.length
                        ? selectedPet.medicalConditions.join(', ')
                        : 'None recorded'}
                    </p>
                  </div>
                </div>

                {selectedPet.specialCare && (
                  <p className="rounded-xl bg-surface-2/60 p-3 text-xs text-ink-900">
                    <strong>Special Care:</strong> {selectedPet.specialCare}
                  </p>
                )}

                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-xl border border-ink-700/10 p-3">
                    <p className="font-extrabold text-ink-700">Owner Contact</p>
                    <p className="mt-1 font-bold text-ink-900">
                      {selectedPet.ownerContact?.name || 'Not set'}
                    </p>
                    {selectedPet.ownerContact?.phone ? (
                      <PhoneNumberButton
                        className="mt-1.5"
                        phone={selectedPet.ownerContact.phone}
                        whatsappMessage={`Hi, this is about ${selectedPet.name} (PawConnect emergency card).`}
                      />
                    ) : (
                      <p className="mt-1 text-ink-700">No phone saved</p>
                    )}
                    {selectedPet.ownerContact?.email && (
                      <ContactActions
                        className="mt-1.5"
                        size="sm"
                        email={selectedPet.ownerContact.email}
                        emailSubject={`${selectedPet.name} – emergency`}
                      />
                    )}
                  </div>
                  <div className="rounded-xl border border-danger/20 bg-danger-50/40 p-3">
                    <p className="font-extrabold text-danger">
                      Emergency Contact
                    </p>
                    <p className="mt-1 font-bold text-ink-900">
                      {selectedPet.emergencyContact?.name || 'Not set'}{' '}
                      {selectedPet.emergencyContact?.relation &&
                        `(${selectedPet.emergencyContact.relation})`}
                    </p>
                    {selectedPet.emergencyContact?.phone ? (
                      <PhoneNumberButton
                        className="mt-1.5"
                        variant="danger"
                        phone={selectedPet.emergencyContact.phone}
                        whatsappMessage={`Urgent: this is about ${selectedPet.name}. Please call me back. (PawConnect)`}
                      />
                    ) : (
                      <p className="mt-1 font-bold text-danger">No phone saved</p>
                    )}
                  </div>
                </div>

                {selectedPet.lastCheckupDate && (
                  <p className="text-[11px] font-semibold text-ink-700">
                    Last recorded vet checkup:{' '}
                    {formatDate(selectedPet.lastCheckupDate)}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1 print:hidden">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.print()}
                    leftIcon={<Printer className="h-3.5 w-3.5" />}
                  >
                    Print Summary
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCopySummary}
                    leftIcon={<Copy className="h-3.5 w-3.5" />}
                  >
                    Copy Summary
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleShareSummary}
                    leftIcon={<Share2 className="h-3.5 w-3.5" />}
                  >
                    Share
                  </Button>
                </div>
              </div>
            )}

            </div>

            {/* Species Emergency Supplies */}
            <div className="h-full rounded-2xl border border-ink-700/10 bg-ivory p-4 lg:col-span-5">
              <div className="mb-2.5 flex items-center gap-2">
                <Package className="h-4 w-4 text-brand-500" />
                <h3 className="font-display text-base font-bold capitalize text-ink-900">
                  {suppliesSpecies}-Specific Emergency Kit Supplies
                </h3>
              </div>
              <ul className="grid gap-2 text-xs text-ink-700">
                {suppliesList.map((item) => (
                  <li key={item} className="flex items-start gap-2 rounded-xl bg-surface-2/50 px-3 py-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* 4 checklists as one interactive board */}
      <section>
        <ChecklistBoard
          checkedMap={checkedMap}
          onToggle={toggleChecklistItem}
          onReset={resetChecklist}
          onMarkAll={markAllChecklist}
          totals={checklistTotals}
        />
      </section>
    </PageTransition>
  );
};

export default EmergencyPage;

