import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CheckSquare,
  Copy,
  ExternalLink,
  LocateFixed,
  MapPin,
  Package,
  Phone,
  Printer,
  Share2,
  ShieldAlert,
  Siren,
  Square,
  WifiOff,
} from 'lucide-react';
import api from '../api/axios';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ProgressBar,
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

const KNOWN_CITIES = ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'];

// FR-EMG-02: default the list to the user's registered city
const normalizeCity = (city) => {
  const trimmed = String(city || '').trim();
  if (!trimmed) return 'all';
  const known = KNOWN_CITIES.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  return known || trimmed;
};

const EmergencyPage = () => {
  const { isAuthenticated, user } = useAuth();

  const [clinics, setClinics] = useState([]);
  const [helplines, setHelplines] = useState(FALLBACK_EMERGENCY_HELPLINES);
  const [pets, setPets] = useState([]);
  const [selectedPetId, setSelectedPetId] = useState('');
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
        if (cityFilter !== 'all') {
          const res = await api.get('/clinics', {
            params: { ...params, city: cityFilter },
          });
          list = res.data?.data?.clinics || [];
        }
        // FR-EMG-02: no emergency clinic in the selected city -> show other areas
        if (cityFilter === 'all' || list.length === 0) {
          const res = await api.get('/clinics', { params });
          list = res.data?.data?.clinics || [];
          if (!isLatest()) return;
          if (cityFilter !== 'all') setNoClinicCity(cityFilter);
        }
        if (!isLatest()) return;
        setClinics(list);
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
      } finally {
        if (isLatest()) setLoadingClinics(false);
      }
    },
    []
  );

  useEffect(() => {
    api
      .get('/emergency/contacts')
      .then((res) => {
        const list = res.data?.data?.contacts;
        if (Array.isArray(list) && list.length > 0) setHelplines(list);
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
          if (list[0]?._id) setSelectedPetId(list[0]._id);
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

  const requestLocation = useCallback(() => {
    // Show clinics immediately; GPS only re-sorts them by distance when it arrives
    fetchEmergencyClinics(null, cityFallback);
    if (!navigator.geolocation) {
      setGeoStatus('denied');
      return;
    }
    setGeoStatus('locating');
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

  const suppliesSpecies = selectedPet?.species || 'dog';
  const suppliesList =
    SUPPLIES_BY_SPECIES[suppliesSpecies] || SUPPLIES_BY_SPECIES.other;

  const buildSummaryText = () => {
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
      toast.success('Medical summary copied to clipboard!');
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  const handleShareSummary = async () => {
    const text = buildSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Emergency Info: ${selectedPet?.name || 'Pet'}`,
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

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Urgent Header Banner */}
      <div className="overflow-hidden relative rounded-3xl border-2 border-danger/30 bg-gradient-to-r from-danger-50 bg-ivory bg-warmth-50 p-6 shadow-soft sm:p-8">
        {/* photo */}
        <img
          src={IMAGES.HOSPITAL}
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
              <Siren className="h-3.5 w-3.5" /> Module 05 · Emergency Pet Assistance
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
            <a href="tel:1122">
              <Button
                variant="danger"
                size="lg"
                leftIcon={<Phone className="h-4 w-4" />}
              >
                Call Rescue 1122
              </Button>
            </a>
            <Link to="/rescue">
              <Button variant="outline" size="lg">
                Report Stray Rescue
              </Button>
            </Link>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-accent-500/60 bg-accent-50 p-3.5 text-xs text-ink-900 dark:bg-accent-700/20">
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

      {/* Nearest 24/7 Emergency Clinics */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink-900">
              Nearest 24/7 Emergency Clinics
            </h2>
            <p className="text-xs text-ink-700">
              {geoStatus === 'granted'
                ? 'Sorted by nearest distance to your current GPS location.'
                : geoStatus === 'denied'
                ? 'Location permission unavailable—showing verified 24/7 clinics by city.'
                : 'Checking nearby 24/7 emergency hospitals…'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {offlineFallback && (
              <Badge variant="accent" size="sm">
                <WifiOff className="h-3 w-3" /> Offline Fallback Data
              </Badge>
            )}
            <Select
              value={cityFallback}
              onChange={(e) => {
                setCityFallback(e.target.value);
                fetchEmergencyClinics(userLocation, e.target.value);
              }}
              wrapperClassName="w-40"
              options={[
                { value: 'all', label: 'All Cities' },
                ...KNOWN_CITIES.map((c) => ({ value: c, label: c })),
                ...(cityFallback !== 'all' && !KNOWN_CITIES.includes(cityFallback)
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
              Refresh GPS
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

        {loadingClinics ? (
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : clinics.length === 0 ? (
          <Card padding="p-5" className="text-center text-sm text-ink-700">
            No emergency clinics are available right now. Please call one of the
            emergency numbers below.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {clinics.map((clinic) => {
              const coords = clinic.location?.coordinates || [73.0551, 33.7215];
              const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`;
              return (
                <Card
                  key={clinic._id}
                  padding="p-5"
                  className="border-danger/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="danger" size="sm" dot>
                      24/7 Emergency
                    </Badge>
                    {clinic.distanceKm !== undefined && (
                      <Badge variant="sky" size="sm">
                        {clinic.distanceKm} km
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-ink-900">
                    {clinic.name}
                  </h3>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-ink-700">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 bg-brand-500" />
                    <span>{clinic.address}</span>
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-700/10 pt-3">
                    <a href={`tel:${clinic.phone}`} className="flex-1">
                      <Button
                        variant="danger"
                        size="sm"
                        fullWidth
                        leftIcon={<Phone className="h-3.5 w-3.5" />}
                      >
                        Call Now
                      </Button>
                    </a>
                    <a href={mapsUrl} target="_blank" rel="noreferrer">
                      <Button
                        variant="outline"
                        size="sm"
                        rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                      >
                        Directions
                      </Button>
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Emergency Helplines + Pet Medical Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* National & Local Helplines */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <Badge variant="brand" size="sm" className="mb-1.5">
                Quick-Dial Directory
              </Badge>
              <h2 className="font-display text-xl font-bold text-ink-900">
                National &amp; Local Emergency Numbers
              </h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-3">
            {helplines.map((line) => (
              <div
                key={line.name}
                className="flex items-start justify-between gap-3 rounded-2xl border border-ink-700/10 bg-surface-2/50 p-3.5"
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
                <a
                  href={`tel:${line.phone}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl text-brand-500 px-3 py-2 text-xs font-extrabold bg-ivory shadow-soft-sm hover:bg-brand-700"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {line.phone}
                </a>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Pet Medical Summary Card */}
        <Card variant="subtle" className="lg:col-span-7">
          <CardHeader>
            <div className="flex-1">
              <Badge variant="success" size="sm" className="mb-1.5">
                ER Ready Card
              </Badge>
              <h2 className="font-display text-xl font-bold text-ink-900">
                Pet Emergency Medical Summary
              </h2>
            </div>
            {pets.length > 0 && (
              <Select
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
                wrapperClassName="w-52"
                options={pets.map((p) => ({
                  value: p._id,
                  label: `${p.name} (${p.species})`,
                }))}
              />
            )}
          </CardHeader>

          <CardBody className="space-y-4">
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
            ) : !selectedPet ? (
              <div className="rounded-2xl border border-ink-700/10 bg-ivory p-5 text-center">
                <p className="text-sm text-ink-700">
                  No pet profiles found yet. Add a pet profile to generate a
                  printable emergency card.
                </p>
                <Link to="/pets" className="mt-3 inline-block">
                  <Button size="sm">Add Pet Profile</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4 rounded-2xl border border-ink-700/12 bg-ivory p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/10 pb-3">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-ink-900">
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
                    <p className="text-ink-700">
                      {selectedPet.ownerContact?.phone || 'No phone'}
                    </p>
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
                    <p className="font-bold text-danger">
                      {selectedPet.emergencyContact?.phone || 'No phone'}
                    </p>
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

            {/* Species Emergency Supplies */}
            <div className="rounded-2xl border border-ink-700/10 bg-ivory p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Package className="h-4 w-4 text-brand-500" />
                <h3 className="font-display text-base font-bold capitalize text-ink-900">
                  {suppliesSpecies}-Specific Emergency Kit Supplies
                </h3>
              </div>
              <ul className="grid gap-1.5 text-xs text-ink-700 sm:grid-cols-2">
                {suppliesList.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* 4 Interactive Checklists */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-danger" />
          <h2 className="font-display text-2xl font-bold text-ink-900">
            Preparedness &amp; First-Aid Checklists
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {Object.entries(EMERGENCY_CHECKLISTS).map(([groupKey, group]) => {
            const doneCount = group.items.filter(
              (_, idx) => checkedMap[`${groupKey}:${idx}`]
            ).length;

            return (
              <Card key={groupKey}>
                <CardHeader>
                  <h3 className="font-display text-lg font-bold text-ink-900">
                    {group.title}
                  </h3>
                  <Badge variant="success" size="sm">
                    {doneCount}/{group.items.length}
                  </Badge>
                </CardHeader>
                <CardBody className="space-y-3">
                  <ProgressBar
                    value={doneCount}
                    max={group.items.length}
                    showPercentage={false}
                    variant="success"
                    size="sm"
                  />
                  <div className="space-y-2">
                    {group.items.map((item, idx) => {
                      const checked = Boolean(checkedMap[`${groupKey}:${idx}`]);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleChecklistItem(groupKey, idx)}
                          className={cn(
                            'flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs font-bold transition',
                            checked
                              ? 'border-success/35 bg-success-50 text-success-700 line-through'
                              : 'text-ink-700/10 bg-surface-2/40 text-ink-900 hover:bg-surface-2/75'
                          )}
                        >
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-success-700" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                          )}
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </section>
    </PageTransition>
  );
};

export default EmergencyPage;

