import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Heart,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import AdoptionPreferencesModal from '../components/adoption/AdoptionPreferencesModal';
import AdoptablePetFormModal from '../components/adoption/AdoptablePetFormModal';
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
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { PET_SPECIES } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { formatCurrency } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import { getFriendlyErrorMessage } from '../utils/validators';

const AdoptionPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const canPost = ['shelter', 'rescuer', 'admin'].includes(user?.role);
  // Shelters and admins list pets; they don't adopt, so they get "My listings"
  // instead of lifestyle preferences and recommendations.
  const isOrgLister = ['shelter', 'admin'].includes(user?.role);
  const [mineOnly, setMineOnly] = useState(false);

  const [pets, setPets] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [recommendedMode, setRecommendedMode] = useState(false);
  const [search, setSearch] = useState('');
  const [species, setSpecies] = useState('all');
  const [gender, setGender] = useState('all');
  const [energyLevel, setEnergyLevel] = useState('all');
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get('type') === 'foster' ? 'foster' : null;
  const [listingType, setListingType] = useState(typeParam || 'all');
  // Clicking "Foster Opportunities" while already on this page still applies it.
  useEffect(() => {
    if (typeParam) setListingType(typeParam);
  }, [typeParam]);
  const [city, setCity] = useState('all');
  const [maxFee, setMaxFee] = useState('');
  const [goodWithChildren, setGoodWithChildren] = useState(false);
  const [goodWithPets, setGoodWithPets] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  // Best matches first once preferences give scores, until the user picks a sort.
  const [sortTouched, setSortTouched] = useState(false);
  useEffect(() => {
    if (!sortTouched && sortBy === 'newest' && pets.some((p) => typeof p.compatibilityScore === 'number')) {
      setSortBy('score');
    }
  }, [pets, sortBy, sortTouched]);
  const [page, setPage] = useState(1);

  const [prefsOpen, setPrefsOpen] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchPets = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      if (recommendedMode && isAuthenticated) {
        const res = await api.get('/adoptions/recommended');
        const list = res.data?.data?.pets || [];
        setPets(list);
        setPagination({ total: list.length, page: 1, totalPages: 1 });
      } else {
        const params = { page, limit: 9 };
        if (mineOnly) {
          params.postedByMe = 'true';
          params.status = 'all';
        }
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (species !== 'all') params.species = species;
        if (gender !== 'all') params.gender = gender;
        if (energyLevel !== 'all') params.energyLevel = energyLevel;
        if (listingType !== 'all') params.listingType = listingType;
        if (city !== 'all') params.city = city;
        if (maxFee !== '') params.maxFee = maxFee;
        if (goodWithChildren) params.goodWithChildren = 'true';
        if (goodWithPets) params.goodWithPets = 'true';
        if (sortBy === 'score') params.sort = 'score';

        const res = await api.get('/adoptions', { params });
        setPets(res.data?.data?.pets || []);
        setPagination(
          res.data?.data?.pagination || { total: 0, page: 1, totalPages: 1 }
        );
      }
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [
    recommendedMode,
    mineOnly,
    isAuthenticated,
    page,
    debouncedSearch,
    species,
    gender,
    energyLevel,
    listingType,
    city,
    maxFee,
    goodWithChildren,
    goodWithPets,
    sortBy,
  ]);

  useEffect(() => {
    fetchPets();
  }, [fetchPets]);

  const handleOpenPrefs = () => {
    if (!isAuthenticated) {
      toast.error('Sign in to save your adoption preferences & see compatibility scores.');
      navigate('/login');
      return;
    }
    setPrefsOpen(true);
  };

  const resetFilters = () => {
    setRecommendedMode(false);
    setSearch('');
    setSpecies('all');
    setGender('all');
    setEnergyLevel('all');
    setListingType('all');
    setCity('all');
    setMaxFee('');
    setGoodWithChildren(false);
    setGoodWithPets(false);
    setSortBy('newest');
    setPage(1);
  };

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <PageBanner
        image={IMAGES.FAMILY_WALK}
        imagePos="50% 35%"
        badge="Adoption &amp; Foster"
        title="Adopt or Foster a Companion"
        subtitle="Find dogs, cats, rabbits and birds looking for a home that suits your schedule and family."
        actions={
          <>
        <div className="flex flex-wrap gap-2.5">
          {isOrgLister ? (
            <Button
              variant={mineOnly ? 'accent' : 'outline'}
              onClick={() => {
                setMineOnly((v) => !v);
                setPage(1);
              }}
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            >
              {mineOnly ? 'Showing my listings' : 'My listings'}
            </Button>
          ) : (
          <Button
            variant="outline"
            onClick={handleOpenPrefs}
            leftIcon={<SlidersHorizontal className="h-4 w-4 text-brand-500" />}
          >
            Lifestyle Preferences
          </Button>
          )}
          {isAuthenticated && !isOrgLister && (
            <Button
              variant={recommendedMode ? 'outline' : 'accent'}
              onClick={() => setRecommendedMode((prev) => !prev)}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              {recommendedMode ? 'Viewing Best Matches' : 'Recommended for Me'}
            </Button>
          )}
          {canPost && (
            <Button
              onClick={() => setPostModalOpen(true)}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Post Listing
            </Button>
          )}
        </div>
          </>
        }
      />

      {/* Filters */}
      {!recommendedMode && (
        <Card padding="p-4" className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <Input
              placeholder="Search pets"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search className="h-4 w-4" />}
            />
            <Select
              value={species}
              onChange={(e) => {
                setSpecies(e.target.value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'All Species' }, ...PET_SPECIES]}
            />
            <Select
              value={listingType}
              onChange={(e) => {
                setListingType(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All listings' },
                { value: 'adoption', label: 'Can be adopted' },
                { value: 'foster', label: 'Can be fostered' },
              ]}
            />
            <Select
              value={energyLevel}
              onChange={(e) => {
                setEnergyLevel(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'Any Energy Level' },
                { value: 'low', label: 'Low Energy' },
                { value: 'medium', label: 'Medium Energy' },
                { value: 'high', label: 'High Energy' },
              ]}
            />
            <Select
              value={gender}
              onChange={(e) => {
                setGender(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'Any Gender' },
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
              ]}
            />
            <Select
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
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-ink-700/10 pt-3 text-xs font-bold text-ink-900">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={goodWithChildren}
                onChange={(e) => {
                  setGoodWithChildren(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 accent-brand-500"
              />
              Good with children
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={goodWithPets}
                onChange={(e) => {
                  setGoodWithPets(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 accent-brand-500"
              />
              Good with other pets
            </label>
            <label className="flex items-center gap-2">
              <span>Price:</span>
              <select
                value={maxFee}
                onChange={(e) => {
                  setMaxFee(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-ink-700/20 bg-ivory px-2.5 py-1 text-xs"
              >
                <option value="">Any price</option>
                <option value="0">Free only</option>
                <option value="2000">Up to Rs. 2,000</option>
                <option value="5000">Up to Rs. 5,000</option>
                <option value="10000">Up to Rs. 10,000</option>
              </select>
            </label>
            {isAuthenticated && (
              <div className="flex items-center gap-2 sm:ml-auto">
                <span>Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setSortTouched(true);
                    setPage(1);
                  }}
                  className="rounded-lg border border-ink-700/20 bg-ivory px-2.5 py-1 text-xs"
                >
                  <option value="newest">Newest first</option>
                  <option value="score">Best match (highest score)</option>
                </select>
              </div>
            )}
          </div>
          {listingType !== 'all' && (
            <p className="mt-2 text-[11px] font-semibold text-ink-500">
              Pets marked &ldquo;Adoption &amp; Foster&rdquo; can be either, so they show
              under both choices. You pick adopt or foster when you send a request.
            </p>
          )}
        </Card>
      )}

      {/* FR-ADO-09: prompt users without saved preferences */}
      {isAuthenticated &&
        !isOrgLister &&
        !loading &&
        pets.length > 0 &&
        pets.every((p) => typeof p.compatibilityScore !== 'number') && (
          <Card padding="p-4" className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-700">
              Complete your adoption preferences to see a compatibility score on each pet.
            </p>
            <Button
              size="sm"
              onClick={() => setPrefsOpen(true)}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              Complete Your Preferences
            </Button>
          </Card>
        )}

      {/* Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchPets} />
      ) : pets.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No adoptable pets match those filters"
          description="Try resetting filters or broadening your city/species selection."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pets.map((pet) => {
              const photo =
                resolveMediaUrl(pet.photos?.[0]) || IMAGES.PLACEHOLDER;
              const compatScore = pet.compatibilityScore;

              return (
                <Card
                  key={pet._id}
                  hoverable
                  padding="p-0"
                  className="flex flex-col overflow-hidden"
                >
                  <div className="relative">
                    <Link to={`/adoption/${pet._id}`}>
                      <SafeImage
                        src={photo}
                        alt={pet.name}
                        className="h-56 w-full object-cover"
                      />
                    </Link>
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <Badge variant="brand" size="sm" className="capitalize">
                        {pet.species}
                      </Badge>
                      <Badge variant="subtle" size="sm" className="capitalize">
                        {pet.listingType === 'both' ? 'Adoption & Foster' : pet.listingType === 'adoption' ? 'Adoption only' : 'Foster only'}
                      </Badge>
                    </div>
                    {compatScore !== undefined && (
                      <div className="absolute right-3 top-3">
                        <Badge
                          variant={
                            compatScore >= 80
                              ? 'done'
                              : compatScore >= 60
                              ? 'upcoming'
                              : 'default'
                          }
                          size="sm"
                        >
                          {compatScore}% Match
                        </Badge>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <Link
                          to={`/adoption/${pet._id}`}
                          className="font-display text-2xl font-bold text-ink-900 hover:text-brand-500"
                        >
                          {pet.name}
                        </Link>
                        <span className="text-xs font-extrabold text-success-700">
                          {pet.adoptionFee > 0
                            ? formatCurrency(pet.adoptionFee)
                            : 'Zero Fee'}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-ink-700">
                        {pet.breed} · {pet.age} ·{' '}
                        <span className="capitalize">{pet.gender}</span>
                      </p>

                      <p className="flex items-center gap-1 text-xs font-semibold text-ink-700">
                        <MapPin className="h-3.5 w-3.5 text-brand-500" />
                        {pet.city} · Energy:{' '}
                        <span className="capitalize">{pet.energyLevel}</span>
                      </p>

                      <div className="flex flex-wrap gap-1">
                        {(pet.personalityTraits || []).slice(0, 3).map((tr) => (
                          <span
                            key={tr}
                            className="rounded-lg bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-ink-900"
                          >
                            {tr}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 border-t border-ink-700/10 pt-3">
                      <Link to={`/adoption/${pet._id}`}>
                        <Button
                          fullWidth
                          variant="outline"
                          size="sm"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        >
                          Meet {pet.name}
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      <AdoptionPreferencesModal
        isOpen={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        onSaved={() => fetchPets()}
      />

      <AdoptablePetFormModal
        isOpen={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onCreated={() => fetchPets()}
      />
    </PageTransition>
  );
};

export default AdoptionPage;

