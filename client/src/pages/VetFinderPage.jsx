import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CalendarCheck,
  Clock,
  Filter,
  Home,
  LocateFixed,
  MapPin,
  Phone,
  Search,
  Siren,
  SlidersHorizontal,
  Stethoscope,
  X,
} from 'lucide-react';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import ClinicMap from '../components/vets/ClinicMap';
import AppointmentModal from '../components/vets/AppointmentModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
  StarRating,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { getFriendlyErrorMessage } from '../utils/validators';

const CITY_CENTERS = {
  all: [33.6844, 73.0479],
  Islamabad: [33.6844, 73.0479],
  Rawalpindi: [33.5651, 73.0169],
  Lahore: [31.5204, 74.3587],
  Karachi: [24.8607, 67.0011],
};

const SERVICE_FILTER_OPTIONS = [
  { key: 'vaccination', label: 'Vaccination' },
  { key: 'surgery', label: 'Surgery' },
  { key: 'grooming', label: 'Grooming' },
  { key: 'dental', label: 'Pet Dental Care' },
  { key: 'exotic-care', label: 'Bird / Rabbit / Fish / Exotic' },
];

const SPECIALIZATION_OPTIONS = [
  { value: 'all', label: 'All Specializations' },
  { value: 'Emergency', label: 'Emergency & Critical Care' },
  { value: 'Surgery', label: 'Surgery & Orthopedics' },
  { value: 'Avian', label: 'Avian & Exotic Medicine' },
  { value: 'Dental', label: 'Dentistry' },
  { value: 'Dermatology', label: 'Dermatology' },
  { value: 'Internal Medicine', label: 'Internal Medicine' },
];

const PET_FILTER_OPTIONS = [
  { value: 'all', label: 'All Pet Types' },
  { value: 'dog', label: 'Dogs' },
  { value: 'cat', label: 'Cats' },
  { value: 'bird', label: 'Birds' },
  { value: 'rabbit', label: 'Rabbits' },
  { value: 'fish', label: 'Fish' },
  { value: 'turtle', label: 'Turtles' },
  { value: 'hamster', label: 'Hamsters' },
  { value: 'exotic', label: 'Exotic Pets' },
];

const VetFinderPage = () => {
  const { user, isAuthenticated } = useAuth();

  const [clinics, setClinics] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('all');
  const [area, setArea] = useState('');
  const [petType, setPetType] = useState('all');
  const [specialization, setSpecialization] = useState('all');
  const [selectedServices, setSelectedServices] = useState([]);
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [homeVisitOnly, setHomeVisitOnly] = useState(false);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [sort, setSort] = useState('rating');
  const [page, setPage] = useState(1);

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [bookingClinic, setBookingClinic] = useState(null);

  const debouncedSearch = useDebounce(search, 300);
  const debouncedArea = useDebounce(area, 300);

  const fetchClinics = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {
        page,
        limit: 8,
        sort,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (city !== 'all') params.city = city;
      if (debouncedArea.trim()) params.area = debouncedArea.trim();
      if (petType !== 'all') params.petType = petType;
      if (specialization !== 'all') params.specialization = specialization;
      if (selectedServices.length > 0) params.service = selectedServices.join(',');
      if (emergencyOnly) params.emergency = 'true';
      if (homeVisitOnly) params.homeVisit = 'true';
      if (openNowOnly) params.openNow = 'true';
      if (userLocation) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
        params.radius = 'all'; // Keep results visible with distance calculation
      }

      const res = await api.get('/clinics', { params });
      setClinics(res.data?.data?.clinics || []);
      setPagination(
        res.data?.data?.pagination || { total: 0, page: 1, totalPages: 1 }
      );
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    debouncedSearch,
    city,
    debouncedArea,
    petType,
    specialization,
    selectedServices,
    emergencyOnly,
    homeVisitOnly,
    openNowOnly,
    userLocation,
  ]);

  useEffect(() => {
    fetchClinics();
  }, [fetchClinics]);

  const toggleService = (key) => {
    setPage(1);
    setSelectedServices((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const resetFilters = () => {
    setSearch('');
    setCity('all');
    setArea('');
    setPetType('all');
    setSpecialization('all');
    setSelectedServices([]);
    setEmergencyOnly(false);
    setHomeVisitOnly(false);
    setOpenNowOnly(false);
    setSort('rating');
    setPage(1);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser. Filter by city instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setSort('nearest');
        setPage(1);
        toast.success('Location detected! Sorting clinics by nearest distance.');
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          toast.error('Location permission denied. Please choose your city from the filter.');
        } else {
          toast.error('Could not determine location. Showing all clinics by city.');
        }
      },
      { timeout: 8000 }
    );
  };

  const mapCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : clinics[0]?.location?.coordinates
    ? [clinics[0].location.coordinates[1], clinics[0].location.coordinates[0]]
    : CITY_CENTERS[city] || CITY_CENTERS.all;

  const filterPanelContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
          <Filter className="h-4 w-4 text-brand-500" />
          Filter Clinics
        </h2>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-bold text-brand-500 hover:underline"
        >
          Reset All
        </button>
      </div>

      <Select
        label="City"
        value={city}
        onChange={(e) => {
          setCity(e.target.value);
          setPage(1);
        }}
        options={[
          { value: 'all', label: 'All Cities' },
          { value: 'Islamabad', label: 'Islamabad' },
          { value: 'Rawalpindi', label: 'Rawalpindi' },
          { value: 'Lahore', label: 'Lahore' },
          { value: 'Karachi', label: 'Karachi' },
        ]}
      />

      <Input
        label="Area / Sector"
        placeholder="e.g., F-7, DHA, Gulberg"
        value={area}
        onChange={(e) => {
          setArea(e.target.value);
          setPage(1);
        }}
      />

      <Select
        label="Pet Type Treated"
        value={petType}
        onChange={(e) => {
          setPetType(e.target.value);
          setPage(1);
        }}
        options={PET_FILTER_OPTIONS}
      />

      <Select
        label="Doctor Specialization"
        value={specialization}
        onChange={(e) => {
          setSpecialization(e.target.value);
          setPage(1);
        }}
        options={SPECIALIZATION_OPTIONS}
      />

      {/* Quick Availability Toggles */}
      <div className="space-y-2 border-t border-ink-700/10 pt-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-ink-700">
          Availability &amp; Visits
        </p>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/50 px-3 py-2 text-xs font-bold text-ink-900">
          <span className="inline-flex items-center gap-1.5 text-danger">
            <Siren className="h-3.5 w-3.5" /> 24/7 Emergency Service
          </span>
          <input
            type="checkbox"
            checked={emergencyOnly}
            onChange={(e) => {
              setEmergencyOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-danger"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/50 px-3 py-2 text-xs font-bold text-ink-900">
          <span className="inline-flex items-center gap-1.5 text-success-700">
            <Clock className="h-3.5 w-3.5" /> Open Now
          </span>
          <input
            type="checkbox"
            checked={openNowOnly}
            onChange={(e) => {
              setOpenNowOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-brand-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-surface-2/50 px-3 py-2 text-xs font-bold text-ink-900">
          <span className="inline-flex items-center gap-1.5">
            <Home className="h-3.5 w-3.5 bg-brand-500" /> Home Visit Available
          </span>
          <input
            type="checkbox"
            checked={homeVisitOnly}
            onChange={(e) => {
              setHomeVisitOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-brand-500"
          />
        </label>
      </div>

      {/* Services Checkboxes */}
      <div className="space-y-2 border-t border-ink-700/10 pt-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-ink-700">
          Services Offered
        </p>
        {SERVICE_FILTER_OPTIONS.map((srv) => (
          <label
            key={srv.key}
            className="flex cursor-pointer items-center justify-between rounded-xl px-2 py-1.5 text-xs font-bold text-ink-900 hover:bg-surface-2/50"
          >
            <span>{srv.label}</span>
            <input
              type="checkbox"
              checked={selectedServices.includes(srv.key)}
              onChange={() => toggleService(srv.key)}
              className="h-4 w-4 accent-brand-500"
            />
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <PageBanner
        image={IMAGES.VET_PUPPY}
        imagePos="50% 40%"
        badge="Veterinary Network"
        title="Veterinary Hospital &amp; Doctor Finder"
        subtitle="Discover verified clinics, emergency hospitals, exotic specialists, and request appointments."
        actions={
          <>
        <div className="flex flex-wrap gap-2">
          {isAuthenticated && (
            <Link to="/appointments">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<CalendarCheck className="h-4 w-4" />}
              >
                My Appointments
              </Button>
            </Link>
          )}
          {(user?.role === 'vet' || user?.role === 'admin') && (
            <Link to="/vet-console">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Stethoscope className="h-4 w-4" />}
              >
                Manage Clinic
              </Button>
            </Link>
          )}
        </div>
          </>
        }
      />

      {/* Top Search & Geolocation Bar */}
      <Card padding="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <Input
            placeholder="Search clinic name, doctor, specialization, or area..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="flex-1"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="md"
              loading={locating}
              onClick={handleUseMyLocation}
              leftIcon={<LocateFixed className="h-4 w-4 text-brand-500" />}
            >
              Use My Location
            </Button>
            <Select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              wrapperClassName="w-44"
              options={[
                { value: 'rating', label: 'Highest Rated' },
                ...(userLocation
                  ? [{ value: 'nearest', label: 'Nearest First' }]
                  : []),
                { value: 'name', label: 'Name (A–Z)' },
              ]}
            />
            <Button
              variant="ghost"
              size="md"
              onClick={() => setMobileFilterOpen(true)}
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
              className="lg:hidden"
            >
              Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Layout: Sidebar + Split List & Map */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <Card padding="p-5" className="sticky top-24">
            {filterPanelContent}
          </Card>
        </aside>

        {/* Results + Map */}
        <div className="space-y-6 lg:col-span-9">
          <div className="grid gap-6 xl:grid-cols-12">
            {/* Results Column */}
            <div className="space-y-4 xl:col-span-6">
              <div className="flex items-center justify-between text-xs font-bold text-ink-700">
                <span>
                  Showing {clinics.length} of {pagination.total} veterinary clinics
                </span>
                {userLocation && (
                  <span className="inline-flex items-center gap-1 text-success-700">
                    <MapPin className="h-3.5 w-3.5" /> Distance enabled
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
                <EmptyState
                  icon={Stethoscope}
                                    title="No clinics match your filters"
                  description="Try widening your city, clearing a service toggle, or resetting filters."
                  actionLabel="Reset Filters"
                  onAction={resetFilters}
                />
              ) : (
                <div className="space-y-4">
                  {clinics.map((clinic) => (
                    <Card
                      key={clinic._id}
                      hoverable
                      padding="p-4"
                      className="overflow-hidden"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row">
                        <Link
                          to={`/vets/${clinic._id}`}
                          className="shrink-0 sm:w-32"
                        >
                          <SafeImage
                            src={clinic.images?.[0] || IMAGES.VET_CLINIC}
                            alt={clinic.name}
                            className="h-32 w-full rounded-xl object-cover"
                          />
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {clinic.isEmergency && (
                                <Badge variant="danger" size="sm" dot>
                                  24/7 ER
                                </Badge>
                              )}
                              <Badge
                                variant={clinic.isOpenNow ? 'done' : 'default'}
                                size="sm"
                              >
                                {clinic.isOpenNow ? 'Open Now' : 'Closed'}
                              </Badge>
                              {clinic.homeVisit && (
                                <Badge variant="sky" size="sm">
                                  Home Visit
                                </Badge>
                              )}
                            </div>

                            <Link
                              to={`/vets/${clinic._id}`}
                              className="mt-1.5 block font-display text-lg font-bold text-ink-900 hover:bg-brand-500"
                            >
                              {clinic.name}
                            </Link>
                            <p className="text-xs font-semibold text-ink-700">
                              {clinic.area ? `${clinic.area}, ` : ''}
                              {clinic.city}
                              {clinic.distanceKm !== undefined &&
                                ` · ${clinic.distanceKm} km away`}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-3">
                              <StarRating
                                value={clinic.rating || 0}
                                readOnly
                                size="sm"
                                showValue
                              />
                              <span className="text-[11px] font-bold text-ink-700">
                                {clinic.doctors?.length || 1} doctor
                                {(clinic.doctors?.length || 1) === 1 ? '' : 's'}
                              </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap gap-1">
                              {(clinic.services || []).slice(0, 4).map((s) => (
                                <span
                                  key={s}
                                  className="rounded-lg bg-surface-2 px-2 py-0.5 text-[10px] font-bold capitalize text-ink-900"
                                >
                                  {s.replace('-', ' ')}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-700/10 pt-3">
                            <Link to={`/vets/${clinic._id}`} className="flex-1">
                              <Button variant="outline" size="sm" fullWidth>
                                View Details
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              onClick={() => setBookingClinic(clinic)}
                            >
                              Book
                            </Button>
                            <a
                              href={`tel:${clinic.phone}`}
                              className="inline-flex h-9 items-center justify-center rounded-xl border border-ink-700/20 bg-surface-2/70 px-2.5 text-ink-900 hover:bg-surface-2"
                              aria-label={`Call ${clinic.name}`}
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}

                  <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.totalPages}
                    onPageChange={setPage}
                    className="pt-2"
                  />
                </div>
              )}
            </div>

            {/* Leaflet OpenStreetMap Column */}
            <div className="xl:col-span-6">
              <div className="sticky top-24">
                <ClinicMap
                  clinics={clinics}
                  userLocation={userLocation}
                  center={mapCenter}
                  zoom={userLocation ? 12 : city === 'all' ? 6 : 12}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setMobileFilterOpen(false)}
            className="fixed inset-0 bg-ink-900/45 backdrop-blur-xs"
          />
          <aside className="fixed bottom-0 left-0 top-0 w-80 max-w-[85vw] overflow-y-auto bg-ivory p-5 shadow-soft-lg">
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded-xl p-1.5 text-ink-700 hover:bg-surface-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanelContent}
            <Button
              fullWidth
              className="mt-6"
              onClick={() => setMobileFilterOpen(false)}
            >
              Show {pagination.total} Results
            </Button>
          </aside>
        </div>
      )}

      <AppointmentModal
        isOpen={Boolean(bookingClinic)}
        onClose={() => setBookingClinic(null)}
        clinic={bookingClinic}
      />
    </PageTransition>
  );
};

export default VetFinderPage;

