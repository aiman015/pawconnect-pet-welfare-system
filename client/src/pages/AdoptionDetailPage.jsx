import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Home,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import ReportContentButton from '../components/common/ReportContentButton';
import WellnessRing from '../components/pets/WellnessRing';
import AdoptionPreferencesModal from '../components/adoption/AdoptionPreferencesModal';
import AdoptionApplicationModal from '../components/adoption/AdoptionApplicationModal';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  ErrorState,
  Skeleton,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../context/NotificationContext';
import { formatCurrency, formatDate } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import { getFriendlyErrorMessage } from '../utils/validators';

const AdoptionDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { refreshNotifications } = useNotifications();

  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [requestType, setRequestType] = useState(null); // 'adopt' | 'foster' | null
  const [myRequest, setMyRequest] = useState(null); // this adopter's latest application for this pet
  const [withdrawing, setWithdrawing] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [closeStatus, setCloseStatus] = useState(null); // 'adopted' | 'fostered' | 'withdrawn' | null
  const [closing, setClosing] = useState(false);

  const fetchPet = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/adoptions/${id}`);
      setPet(res.data?.data?.pet || null);
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPet();
  }, [fetchPet]);

  const handleOpenRequest = (type) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to submit an adoption or foster request.');
      navigate('/login');
      return;
    }
    setRequestType(type);
  };

  // The adopter's own application for this pet (any status, newest first)
  const fetchMyRequest = useCallback(async () => {
    if (!isAuthenticated) {
      setMyRequest(null);
      return;
    }
    try {
      const res = await api.get('/adoptions/requests/mine');
      const mine = (res.data?.data?.requests || []).filter(
        (r) => String(r.pet?._id || r.pet) === String(id)
      );
      setMyRequest(mine[0] || null);
    } catch {
      setMyRequest(null);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    fetchMyRequest();
  }, [fetchMyRequest]);

  const handleApplicationSubmitted = () => {
    fetchMyRequest();
    refreshNotifications();
  };

  const handleWithdraw = async () => {
    if (!myRequest) return;
    setWithdrawing(true);
    try {
      await api.patch(`/adoptions/requests/${myRequest._id}/status`, {
        status: 'withdrawn',
      });
      toast.success('Your application was withdrawn.');
      await fetchMyRequest();
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setWithdrawing(false);
    }
  };

  const handleCloseListing = async () => {
    if (!closeStatus) return;
    setClosing(true);
    try {
      const res = await api.patch(`/adoptions/${id}/close`, { status: closeStatus });
      toast.success(res.data?.message || 'Listing closed.');
      setCloseStatus(null);
      fetchPet();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setClosing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-72 w-full rounded-3xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMsg || !pet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={errorMsg || 'Pet listing not found.'} onRetry={fetchPet} />
      </div>
    );
  }

  const photo = resolveMediaUrl(pet.photos?.[0]) || IMAGES.PLACEHOLDER;
  const isAvailable = pet.status === 'available';
    const isOwnListing =
    user && (pet.postedBy?._id === user._id || pet.postedBy === user._id);
  const hasScore = typeof pet.compatibilityScore === 'number';
  const hasActiveRequest =
    myRequest && ['pending', 'approved'].includes(myRequest.status);

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/adoption"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-ink-700 hover:bg-surface-2 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Adoption &amp; Foster
        </Link>
        <ReportContentButton
          targetType="adoption"
          targetId={pet._id}
          targetTitle={pet.name}
        />
      </div>

      {/* Hero Pet Card */}
      <Card variant="elevated" padding="p-0" className="overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-5">
            <SafeImage
              src={photo}
              alt={pet.name}
              className="h-72 w-full object-cover md:h-full"
            />
          </div>

          <div className="flex flex-col justify-between space-y-5 p-6 sm:p-8 md:col-span-7">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant="brand" className="capitalize">
                  {pet.species}
                </Badge>
                <Badge
                  variant={isAvailable ? 'done' : 'accent'}
                  className="capitalize"
                  dot
                >
                  {pet.status}
                </Badge>
                <Badge variant="success" className="capitalize">
                  Energy: {pet.energyLevel}
                </Badge>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">
                  {pet.name}
                </h1>
                <span className="font-display text-xl font-bold text-success-700">
                  {pet.adoptionFee > 0
                    ? `Fee: ${formatCurrency(pet.adoptionFee)}`
                    : 'Zero Adoption Fee'}
                </span>
              </div>

              <p className="text-sm font-bold text-ink-700">
                {pet.breed} · {pet.age} ·{' '}
                <span className="capitalize">{pet.gender}</span> ·{' '}
                <span className="capitalize">{pet.size}</span> size
              </p>

              <p className="flex items-center gap-1.5 text-sm text-ink-700">
                <MapPin className="h-4 w-4 text-brand-500" />
                {pet.city} · Posted by{' '}
                <strong className="text-ink-900">
                  {pet.postedBy?.name || 'Rescue Partner'}
                </strong>
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {(pet.personalityTraits || []).map((tr) => (
                  <Badge key={tr} variant="subtle" size="sm">
                    {tr}
                  </Badge>
                ))}
              </div>

              <div className="grid gap-2 pt-2 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-xl bg-surface-2/60 px-3 py-2 font-bold">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      pet.goodWithChildren ? 'text-success-700' : 'text-ink-700/50'
                    }`}
                  />
                  <span>
                    {pet.goodWithChildren
                      ? 'Good with children'
                      : 'Prefers adult/older-kid home'}
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-surface-2/60 px-3 py-2 font-bold">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      pet.goodWithPets ? 'text-success-700' : 'text-ink-700/50'
                    }`}
                  />
                  <span>
                    {pet.goodWithPets
                      ? 'Good with other pets'
                      : 'Best as only pet'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-ink-700/10 pt-5">
              {isAvailable && !isOwnListing && hasActiveRequest ? (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 py-3">
                  <div>
                    <p className="text-sm font-extrabold text-ink-900">
                      You applied to {myRequest.type === 'foster' ? 'foster' : 'adopt'} {pet.name}
                    </p>
                    <p className="text-xs text-ink-500">
                      Submitted {formatDate(myRequest.createdAt)}
                    </p>
                  </div>
                  <Badge variant={myRequest.status === 'approved' ? 'success' : 'accent'} className="capitalize">
                    {myRequest.status}
                  </Badge>
                  {myRequest.status === 'pending' && (
                    <Button size="sm" variant="outline" loading={withdrawing} onClick={handleWithdraw}>
                      Withdraw application
                    </Button>
                  )}
                </div>
              ) : isAvailable && !isOwnListing ? (
                <>
                  {(pet.listingType === 'adoption' ||
                    pet.listingType === 'both') && (
                    <Button
                      size="lg"
                      onClick={() => handleOpenRequest('adopt')}
                      leftIcon={<Heart className="h-4 w-4" />}
                    >
                      Adopt {pet.name}
                    </Button>
                  )}
                  {(pet.listingType === 'foster' ||
                    pet.listingType === 'both') && (
                    <Button
                      size="lg"
                      variant="secondary"
                      onClick={() => handleOpenRequest('foster')}
                      leftIcon={<Home className="h-4 w-4" />}
                    >
                      Foster {pet.name}
                    </Button>
                  )}
                </>
              ) : isOwnListing ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">Your Listing</Badge>
                  <Link to="/dashboard">
                    <Button size="sm" variant="ghost">
                      View applications
                    </Button>
                  </Link>
                  {['available', 'pending'].includes(pet.status) ? (
                    <>
                      <Button
                        size="sm"
                        leftIcon={<CheckCircle2 className="h-4 w-4" />}
                        onClick={() => setCloseStatus('adopted')}
                      >
                        Mark Adopted
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Home className="h-4 w-4" />}
                        onClick={() => setCloseStatus('fostered')}
                      >
                        Mark Fostered
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<XCircle className="h-4 w-4" />}
                        onClick={() => setCloseStatus('withdrawn')}
                      >
                        Withdraw
                      </Button>
                    </>
                  ) : (
                    <Badge variant="done" className="capitalize">
                      Closed: {pet.status}
                    </Badge>
                  )}
                </div>
              ) : (
                <Badge variant="done" className="capitalize">
                  {pet.status === 'withdrawn' ? 'Listing withdrawn' : `Already ${pet.status}`}
                </Badge>
              )}

              {pet.postedBy?.phone && (
                <a href={`tel:${pet.postedBy.phone}`}>
                  <Button
                    size="lg"
                    variant="outline"
                    leftIcon={<Phone className="h-4 w-4" />}
                  >
                    Call Shelter
                  </Button>
                </a>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Rescue Story + Why This Pet Suits You */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <h2 className="font-display text-xl font-bold text-ink-900">
              {pet.name}&apos;s Rescue Story &amp; Health
            </h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-900">
              {pet.rescueStory ||
                `${pet.name} is cared for by ${pet.postedBy?.name || 'our shelter team'} and ready for a warm home.`}
            </p>
            <div className="grid gap-3 rounded-2xl bg-surface-2/55 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-extrabold text-ink-700">Health Status</p>
                <p className="mt-1 font-bold text-ink-900">
                  {pet.healthStatus}
                </p>
              </div>
              <div>
                <p className="font-extrabold text-ink-700">Vaccination Status</p>
                <p className="mt-1 inline-flex items-center gap-1 font-bold capitalize text-success-700">
                  <ShieldCheck className="h-4 w-4" />
                  {String(pet.vaccinationStatus).replace(/_/g, ' ')}
                </p>
              </div>
            </div>
            {pet.specialNeeds && (
              <div className="rounded-xl border border-accent-500/45 bg-accent-50 p-3 text-xs text-ink-900">
                <strong>Special Care Notes:</strong> {pet.specialNeeds}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Why This Pet Suits You */}
        <Card variant="subtle" className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-brand-500" />
              <h2 className="font-display text-xl font-bold text-ink-900">
                Why {pet.name} Suits You
              </h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            {!isAuthenticated ? (
              <div className="space-y-3 rounded-2xl bg-ivory p-4 text-center">
                <p className="text-xs text-ink-700">
                  Sign in and complete your 3-step lifestyle preferences to see
                  your personalized compatibility score with {pet.name}.
                </p>
                <Link to="/login" className="inline-block">
                  <Button size="sm">Sign In to Check Match</Button>
                </Link>
              </div>
                        ) : isOwnListing ? (
              <div className="rounded-2xl bg-ivory p-4 text-center text-xs text-ink-700">
                This is your listing. Compatibility scores are shown to
                adopters who have saved their preferences.
              </div>
            ) : !hasScore ? (
              <div className="space-y-3 rounded-2xl bg-ivory p-4 text-center">
                <p className="text-xs text-ink-700">
                  Complete your adoption preferences to see how well{' '}
                  {pet.name} matches your home and lifestyle.
                </p>
                <Button size="sm" onClick={() => setPrefsOpen(true)}>
                  Complete Your Preferences
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-4 rounded-2xl bg-ivory p-4">
                  <WellnessRing
                    score={pet.compatibilityScore}
                    label="Match Score"
                    size={78}
                    strokeWidth={7}
                  />
                  <div className="text-xs text-ink-700">
                    <p className="font-extrabold text-ink-900">
                      Compatibility Analysis
                    </p>
                    <p className="mt-0.5">
                      Based on your home type, daily schedule, family, and
                      budget.
                    </p>
                    <button
                      type="button"
                      onClick={() => setPrefsOpen(true)}
                      className="mt-1.5 font-extrabold text-brand-500 hover:underline"
                    >
                      Update Preferences
                    </button>
                  </div>
                </div>

                                {/* FR-ADO-07: satisfied and unsatisfied criteria */}
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="mb-1.5 font-extrabold text-success-700">
                      What matches ({(pet.compatibilityMet || []).length})
                    </p>
                    <ul className="space-y-1.5">
                      {(pet.compatibilityMet || []).map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 rounded-xl bg-success-50 px-3 py-2 font-bold text-success-700"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="mb-1.5 font-extrabold text-ink-900">
                      What doesn&apos;t match ({(pet.compatibilityUnmet || []).length})
                    </p>
                    {(pet.compatibilityUnmet || []).length === 0 ? (
                      <p className="rounded-xl bg-surface-2/60 px-3 py-2 text-ink-700">
                        Nothing. Every criterion you set is satisfied.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {pet.compatibilityUnmet.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 rounded-xl bg-accent-50 px-3 py-2 font-bold text-ink-900"
                          >
                            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Request Adoption/Foster Modal (validated on client AND server) */}
      <AdoptionApplicationModal
        isOpen={Boolean(requestType)}
        onClose={() => setRequestType(null)}
        pet={pet}
        type={requestType}
        user={user}
        compatibilityScore={hasScore ? pet.compatibilityScore : undefined}
        onSubmitted={handleApplicationSubmitted}
      />

      <AdoptionPreferencesModal
        isOpen={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        onSaved={() => fetchPet()}
      />

      <ConfirmDialog
        isOpen={Boolean(closeStatus)}
        onClose={() => setCloseStatus(null)}
        onConfirm={handleCloseListing}
        loading={closing}
        variant={closeStatus === 'withdrawn' ? 'danger' : 'success'}
        title={`Close listing as ${closeStatus || ''}?`}
        message={`${pet.name} will no longer appear in public adoption results, and any pending requests will be declined. This cannot be undone.`}
        confirmLabel="Yes, close listing"
      />
    </PageTransition>
  );
};

export default AdoptionDetailPage;