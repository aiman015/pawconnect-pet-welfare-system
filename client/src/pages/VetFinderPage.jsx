import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CalendarCheck,
  Clock,
  LocateFixed,
  MapPin,
  Search,
  Siren,
  Stethoscope,
  X,
} from 'lucide-react';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import PageTransition from '../components/common/PageTransition';
import ClinicMap, { PAKISTAN_CENTER, PAKISTAN_ZOOM } from '../components/vets/ClinicMap';
import AppointmentModal from '../components/vets/AppointmentModal';
import ClinicCard from '../components/vets/ClinicCard';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { getFriendlyErrorMessage } from '../utils/validators';

const PET_OPTIONS = [
  { value: 'all', label: 'Any pet' },
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'bird', label: 'Bird' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'exotic', label: 'Other / exotic pet' },
];

const SORT_OPTIONS = [
  { value: 'rating', label: 'Top rated' },
  { value: 'name', label: 'Name (A–Z)' },
];

// A round on/off button for the two quick filters.
const QuickToggle = ({ active, onClick, icon: Icon, label, tone }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 ${
      active
        ? tone === 'danger'
          ? 'border-danger bg-danger text-white'
          : 'border-brand-500 bg-brand-500 text-white'
        : 'border-line bg-surface text-ink-900 hover:bg-surface-2'
    }`}
  >
    <Icon className={`h-4 w-4 ${active ? '' : tone === 'danger' ? 'text-danger' : 'text-brand-500'}`} />
    {label}
  </button>
);

const VetFinderPage = () => {
  const { user, isAuthenticated } = useAuth();
  const isVetUser = user?.role === 'vet';
  const isAdminUser = user?.role === 'admin';
  const isMine = (clinic) =>
    Boolean(user?._id) && String(clinic.owner?._id || clinic.owner) === String(user._id);

  const [clinics, setClinics] = useState([]);
  const [mapClinics, setMapClinics] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [filterOptions, setFilterOptions] = useState({ cities: [], areas: [] });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  // Only the newest request may update the list, so a slow older reply
  // can never overwrite the results of what was typed last.
  const requestIdRef = useRef(0);

  // Search
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('all');
  const [area, setArea] = useState('all');
  const [petType, setPetType] = useState('all');
  const [searchParams] = useSearchParams();
  const emergencyParam = searchParams.get('emergency') === '1';
  const [emergencyOnly, setEmergencyOnly] = useState(emergencyParam);
  // Clicking "24/7 Vet Clinics" while already on this page still switches it on.
  useEffect(() => {
    if (emergencyParam) setEmergencyOnly(true);
  }, [emergencyParam]);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [sort, setSort] = useState('rating');
  const [page, setPage] = useState(1);

  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [bookingClinic, setBookingClinic] = useState(null);

  const debouncedSearch = useDebounce(search, 300);
  const searchText = debouncedSearch.trim().slice(0, 80);

  const fetchClinics = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isLatest = () => requestId === requestIdRef.current;
    setLoading(true);
    setErrorMsg('');
    try {
      const params = { page, limit: 8, sort };
      if (searchText) params.search = searchText;
      if (city !== 'all') params.city = city;
      if (area !== 'all') params.area = area;
      if (petType !== 'all') params.petType = petType;
      if (emergencyOnly) params.emergency = 'true';
      if (openNowOnly) params.openNow = 'true';
      if (userLocation) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
        params.radius = 'all'; // keep every clinic, just add the distance
      }

      const res = await api.get('/clinics', { params });
      if (!isLatest()) return;
      const found = res.data?.data?.clinics || [];
      setClinics(found);
      setMapClinics(res.data?.data?.mapClinics || found);
      setPagination(res.data?.data?.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (error) {
      if (isLatest()) setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, [page, sort, searchText, city, area, petType, emergencyOnly, openNowOnly, userLocation]);

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  // Cities and areas that really have clinics.
  useEffect(() => {
    api
      .get('/clinics/filters')
      .then((res) => {
        setFilterOptions({
          cities: res.data?.data?.cities || [],
          areas: res.data?.data?.areas || [],
        });
      })
      .catch(() => {});
  }, []);

  const cityOptions = useMemo(
    () => [
      { value: 'all', label: 'All of Pakistan' },
      ...filterOptions.cities.map((c) => ({ value: c.name, label: c.name })),
    ],
    [filterOptions.cities]
  );

  // Areas of the chosen city only.
  const areaOptions = useMemo(() => {
    if (city === 'all') return [{ value: 'all', label: 'Pick a city first' }];
    const inCity = filterOptions.areas.filter(
      (a) => a.city.toLowerCase() === city.toLowerCase()
    );
    return [
      { value: 'all', label: 'All areas' },
      ...inCity.map((a) => ({ value: a.area, label: a.area })),
    ];
  }, [city, filterOptions.areas]);

  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  // Each active filter, with a way to remove just that one.
  const activeFilters = [
    searchText && { key: 'search', label: `“${searchText}”`, clear: () => setSearch('') },
    city !== 'all' && {
      key: 'city',
      label: city,
      clear: () => {
        setCity('all');
        setArea('all');
      },
    },
    area !== 'all' && { key: 'area', label: area, clear: () => setArea('all') },
    petType !== 'all' && {
      key: 'pet',
      label: PET_OPTIONS.find((p) => p.value === petType)?.label,
      clear: () => setPetType('all'),
    },
    emergencyOnly && { key: 'er', label: '24/7 Emergency', clear: () => setEmergencyOnly(false) },
    openNowOnly && { key: 'open', label: 'Open now', clear: () => setOpenNowOnly(false) },
  ].filter(Boolean);

  const clearAll = () => {
    setSearch('');
    setCity('all');
    setArea('all');
    setPetType('all');
    setEmergencyOnly(false);
    setOpenNowOnly(false);
    setPage(1);
  };

  // Changes whenever the result set changes, so the map re-fits to the pins.
  const mapFocusKey = JSON.stringify([
    searchText,
    city,
    area,
    petType,
    emergencyOnly,
    openNowOnly,
    mapClinics.length,
  ]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Your browser cannot share location. Pick your city instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort('nearest');
        setPage(1);
        toast.success('Showing the nearest clinics first.');
      },
      (err) => {
        setLocating(false);
        toast.error(
          err.code === 1
            ? 'Location permission was denied. Pick your city instead.'
            : 'Could not find your location. Pick your city instead.'
        );
      },
      { timeout: 8000 }
    );
  };

  const resultLabel = loading
    ? 'Searching clinics…'
    : `${pagination.total} clinic${pagination.total === 1 ? '' : 's'} found`;

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <PageBanner
        image={IMAGES.VET_PUPPY}
        imagePos="50% 40%"
        badge="Veterinary Network"
        title="Find a Vet"
        subtitle={
          isVetUser
            ? 'Browse clinics across Pakistan and see how your own clinics appear to pet owners. Yours are marked “Your clinic”.'
            : isAdminUser
            ? 'Browse every clinic listing. Unverified clinics can be checked from the Admin Console.'
            : 'Search real veterinary clinics across Pakistan, see them on the map and request an appointment.'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {isVetUser ? (
              <>
                <Link to="/vet-console">
                  <Button variant="outline" size="sm" leftIcon={<CalendarCheck className="h-4 w-4" />}>
                    Visit Requests
                  </Button>
                </Link>
                <Link to="/vet-console?tab=clinic">
                  <Button variant="outline" size="sm" leftIcon={<Stethoscope className="h-4 w-4" />}>
                    Manage My Clinics
                  </Button>
                </Link>
              </>
            ) : isAdminUser ? (
              <Link to="/dashboard/admin">
                <Button variant="outline" size="sm" leftIcon={<Stethoscope className="h-4 w-4" />}>
                  Admin Console
                </Button>
              </Link>
            ) : (
              isAuthenticated && (
                <Link to="/appointments">
                  <Button variant="outline" size="sm" leftIcon={<CalendarCheck className="h-4 w-4" />}>
                    My Appointments
                  </Button>
                </Link>
              )
            )}
          </div>
        }
      />

      {/* One search bar */}
      <Card padding="p-4 sm:p-5" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            aria-label="Search clinics"
            placeholder="Search a clinic, doctor or area…"
            value={search}
            maxLength={80}
            onChange={(e) => updateFilter(setSearch)(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="flex-1"
          />
          <Button
            variant="outline"
            loading={locating}
            onClick={handleUseMyLocation}
            leftIcon={<LocateFixed className="h-4 w-4 text-brand-500" />}
            className="shrink-0"
          >
            {userLocation ? 'Location on' : 'Near me'}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Select
            label="City"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setArea('all');
              setPage(1);
            }}
            options={cityOptions}
          />
          <Select
            label="Area"
            value={area}
            disabled={city === 'all'}
            onChange={(e) => updateFilter(setArea)(e.target.value)}
            options={areaOptions}
          />
          <Select
            label="Pet"
            value={petType}
            onChange={(e) => updateFilter(setPetType)(e.target.value)}
            options={PET_OPTIONS}
          />
          <Select
            label="Sort by"
            value={sort}
            onChange={(e) => updateFilter(setSort)(e.target.value)}
            options={
              userLocation
                ? [{ value: 'nearest', label: 'Nearest first' }, ...SORT_OPTIONS]
                : SORT_OPTIONS
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <QuickToggle
            active={emergencyOnly}
            onClick={() => updateFilter(setEmergencyOnly)(!emergencyOnly)}
            icon={Siren}
            label="24/7 Emergency"
            tone="danger"
          />
          <QuickToggle
            active={openNowOnly}
            onClick={() => updateFilter(setOpenNowOnly)(!openNowOnly)}
            icon={Clock}
            label="Open now"
          />
          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="ml-auto text-sm font-bold text-brand-500 hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
      </Card>

      {/* Results + map */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7" aria-label="Clinic results">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-ink-900" aria-live="polite">
              {resultLabel}
            </p>
            {userLocation && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-success-700">
                <MapPin className="h-3.5 w-3.5" /> Distances shown
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : errorMsg ? (
            <ErrorState message={errorMsg} onRetry={fetchClinics} />
          ) : clinics.length === 0 ? (
            <Card padding="p-6" className="text-center">
              <EmptyState
                icon={Stethoscope}
                title="No clinic found"
                description={
                  activeFilters.length > 0
                    ? 'Remove one of these to see more clinics:'
                    : 'No clinics are listed yet.'
                }
              />
              {activeFilters.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {activeFilters.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => {
                        f.clear();
                        setPage(1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink-900 hover:border-danger/40 hover:text-danger"
                    >
                      {f.label}
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ))}
                  <Button size="sm" onClick={clearAll}>
                    Show all clinics
                  </Button>
                </div>
              )}
            </Card>
          ) : (
            <div className="space-y-4">
              {clinics.map((clinic, index) => (
                <ClinicCard
                  key={clinic._id}
                  clinic={clinic}
                  isMine={isMine(clinic)}
                  onBook={isAdminUser || isMine(clinic) ? undefined : setBookingClinic}
                  priority={index < 4}
                />
              ))}
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                className="pt-2"
              />
            </div>
          )}
        </section>

        <aside className="lg:col-span-5" aria-label="Map">
          <div className="lg:sticky lg:top-24">
            <ClinicMap
              clinics={mapClinics}
              userLocation={userLocation}
              center={PAKISTAN_CENTER}
              zoom={PAKISTAN_ZOOM}
              fitToClinics
              focusKey={mapFocusKey}
            />
            <p className="mt-2 text-xs text-ink-500">
              {mapClinics.length} clinic{mapClinics.length === 1 ? '' : 's'} on the map.
            </p>
          </div>
        </aside>
      </div>

      <AppointmentModal
        isOpen={Boolean(bookingClinic)}
        onClose={() => setBookingClinic(null)}
        clinic={bookingClinic}
      />
    </PageTransition>
  );
};

export default VetFinderPage;
