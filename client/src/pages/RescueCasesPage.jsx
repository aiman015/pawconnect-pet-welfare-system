import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  LayoutGrid,
  Map as MapIcon,
  Plus,
  Search,
  Siren,
} from 'lucide-react';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import RescueCaseCard from '../components/rescue/RescueCaseCard';
import RescueMap from '../components/rescue/RescueMap';
import {
  RESCUE_CONDITION_OPTIONS,
  RESCUE_STATUS_STEPS,
  RESCUE_URGENCY_OPTIONS,
} from '../components/rescue/rescueConstants';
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
import { PET_SPECIES } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useNotifications } from '../context/NotificationContext';
import { cn } from '../utils/cn';
import { getFriendlyErrorMessage } from '../utils/validators';

const RescueCasesPage = () => {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const canClaim = ['rescuer', 'shelter', 'admin'].includes(user?.role);

  // "?view=map" opens straight on the map (e.g. from "View Rescue Map").
  const [searchParams] = useSearchParams();
  const [viewMode, setViewModeRaw] = useState(
    searchParams.get('view') === 'map' ? 'map' : 'cards'
  ); // cards | map
  const [rescues, setRescues] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [claimingId, setClaimingId] = useState('');

  const [search, setSearch] = useState('');
  // "Active" cases by default: resolved ones only when asked for.
  const [statusFilter, setStatusFilter] = useState('open');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [animalFilter, setAnimalFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  // Switching between cards and map starts again from page 1.
  const setViewMode = (mode) => {
    setViewModeRaw(mode);
    setPage(1);
  };

  // Clicking "View Rescue Map" again while already here still opens the map.
  const viewParam = searchParams.get('view');
  useEffect(() => {
    if (viewParam === 'map') setViewModeRaw('map');
  }, [viewParam]);

  const fetchRescues = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      // The map shows up to 50 cases at once (the most the server sends).
      const params = { page: viewMode === 'map' ? 1 : page, limit: viewMode === 'map' ? 50 : 9 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      if (urgencyFilter !== 'all') params.urgency = urgencyFilter;
      if (conditionFilter !== 'all') params.condition = conditionFilter;
      if (animalFilter !== 'all') params.animalType = animalFilter;
      if (cityFilter !== 'all') params.city = cityFilter;

      const res = await api.get('/rescues', { params });
      setRescues(res.data?.data?.rescues || []);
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
    viewMode,
    debouncedSearch,
    statusFilter,
    urgencyFilter,
    conditionFilter,
    animalFilter,
    cityFilter,
  ]);

  useEffect(() => {
    fetchRescues();
  }, [fetchRescues]);

  const handleClaimCase = async (rescue) => {
    setClaimingId(rescue._id);
    try {
      const res = await api.patch(`/rescues/${rescue._id}/assign`);
      setRescues((prev) =>
        prev.map((item) =>
          item._id === rescue._id ? res.data.data.rescue : item
        )
      );
      toast.success('Rescue case claimed! Stay safe out there.');
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setClaimingId('');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('open');
    setUrgencyFilter('all');
    setConditionFilter('all');
    setAnimalFilter('all');
    setCityFilter('all');
    setPage(1);
  };

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <PageBanner
        image={IMAGES.STRAY_DRAIN}
        imagePos="50% 45%"
        badge="Stray &amp; Rescue Network"
        title="Active Rescue Cases"
        subtitle="Track geo-tagged rescues from initial report to veterinary recovery and adoption."
        actions={
          <>
        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Toggle */}
          <div className="inline-flex rounded-xl border border-ink-700/15 bg-surface-2/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition',
                viewMode === 'cards'
                  ? 'bg-ivory text-ink-900 shadow-soft-sm'
                  : 'text-ink-700 hover:text-ink-900'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Card View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition',
                viewMode === 'map'
                  ? 'bg-ivory text-ink-900 shadow-soft-sm'
                  : 'text-ink-700 hover:text-ink-900'
              )}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map View
            </button>
          </div>

          <Link to="/rescue/report">
            <Button leftIcon={<Plus className="h-4 w-4" />}>
              Report Stray / Injured Animal
            </Button>
          </Link>
        </div>
          </>
        }
      />

      {/* Prominent Shelter Guidance Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-accent-500/60 bg-accent-50 p-4 text-xs text-ink-900 sm:text-sm">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
        <p>
          For real-world situations, please also contact your nearest local
          shelter or rescue organization for guidance on found or stray animals.
        </p>
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            placeholder="Search area, notes..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'open', label: 'Active cases' },
              ...RESCUE_STATUS_STEPS.map((s) => ({
                value: s.key,
                label: s.label,
              })),
            ]}
          />
          <Select
            value={urgencyFilter}
            onChange={(e) => {
              setUrgencyFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Urgencies' },
              ...RESCUE_URGENCY_OPTIONS.map((u) => ({
                value: u.value,
                label: u.label,
              })),
            ]}
          />
          <Select
            value={conditionFilter}
            onChange={(e) => {
              setConditionFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Conditions' },
              ...RESCUE_CONDITION_OPTIONS,
            ]}
          />
          <Select
            value={animalFilter}
            onChange={(e) => {
              setAnimalFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Animals' },
              ...PET_SPECIES,
            ]}
          />
          <Select
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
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
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchRescues} />
      ) : rescues.length === 0 ? (
        <EmptyState
          icon={Siren}
          title="No rescue cases match these filters"
          description="Try clearing filters or submit a new stray/rescue report if an animal needs help."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : viewMode === 'map' ? (
        <>
        {pagination.total > rescues.length && (
          <p className="rounded-xl border border-accent-500/40 bg-accent-50 px-4 py-2.5 text-xs font-semibold text-ink-900">
            Showing the {rescues.length} newest of {pagination.total} matching cases. Use the
            filters (city, urgency…) to see the others on the map.
          </p>
        )}
        <RescueMap
          rescues={rescues}
          heightClass="h-[560px]"
          center={
            rescues[0]?.location?.coordinates
              ? [
                  rescues[0].location.coordinates[1],
                  rescues[0].location.coordinates[0],
                ]
              : [33.6844, 73.0479]
          }
          zoom={cityFilter === 'all' ? 6 : 12}
          fitToRescues
        />
        </>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rescues.map((r) => (
              <RescueCaseCard
                key={r._id}
                rescue={r}
                canClaim={canClaim}
                claiming={claimingId === r._id}
                onClaim={handleClaimCase}
              />
            ))}
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </PageTransition>
  );
};

export default RescueCasesPage;

