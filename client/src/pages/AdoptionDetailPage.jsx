import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Cake,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Handshake,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Ruler,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  XCircle,
  Zap,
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
  const [activePhoto, setActivePhoto] = useState(0);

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

  const photoList = (pet.photos || []).map((p) => resolveMediaUrl(p)).filter(Boolean);
  const photo = photoList[activePhoto] || photoList[0] || IMAGES.PLACEHOLDER;
  const isAvailable = pet.status === 'available';
  const isOwnListing =
    user && (pet.postedBy?._id === user._id || pet.postedBy === user._id);
  const hasScore = typeof pet.compatibilityScore === 'number';
  const hasActiveRequest =
    myRequest && ['pending', 'approved'].includes(myRequest.status);
  const posterName = pet.postedBy?.name || 'Rescue Partner';
  const posterRole = pet.postedBy?.role;
  const callLabel =
    posterRole === 'shelter'
      ? 'Call Shelter'
      : posterRole === 'rescuer'
      ? 'Call Rescuer'
      : `Call ${posterName.split(' ')[0]}`;
  const feeLabel =
    pet.adoptionFee > 0
      ? `${posterRole === 'owner' ? 'Re-homing fee' : 'Adoption fee'}: ${formatCurrency(pet.adoptionFee)}`
      : 'Zero adoption fee';
  const listingLabel =
    pet.listingType === 'both'
      ? 'Adoption & Foster'
      : pet.listingType === 'adoption'
      ? 'Adoption only'
      : 'Foster only';

  const facts = [
    { icon: Cake, label: 'Age', value: pet.age || 'Unknown' },
    { icon: Users, label: 'Gender', value: pet.gender || 'Unknown' },
    { icon: Ruler, label: 'Size', value: pet.size || 'Medium' },
    { icon: Zap, label: 'Energy', value: pet.energyLevel || 'Medium' },
  ];

  const careFacts = [
    {
      icon: ShieldCheck,
      label: 'Vaccination',
      value: String(pet.vaccinationStatus || 'unknown').replace(/_/g, ' '),
    },
    { icon: Heart, label: 'Health', value: pet.healthStatus || 'Not stated' },
    {
      icon: Wallet,
      label: 'Monthly care',
      value: pet.estimatedMonthlyCost ? `~${formatCurrency(pet.estimatedMonthlyCost)}` : 'Not stated',
    },
    {
      icon: Clock,
      label: 'Daily time',
      value: pet.dailyCareHoursNeeded ? `~${pet.dailyCareHoursNeeded} h/day` : 'Not stated',
    },
  ];

  const steps = [
    { icon: ClipboardList, title: 'Apply', text: 'Send a short application about your home.' },
    { icon: MessageCircle, title: 'Review', text: `${posterName} reviews it and replies here.` },
    { icon: CalendarCheck, title: 'Meet', text: `Meet ${pet.name} before deciding.` },
    { icon: Handshake, title: 'Handover', text: 'Agree a day and welcome them home.' },
  ];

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
            ownerId={pet.postedBy}
          targetId={pet._id}
          targetTitle={pet.name}
        />
      </div>

      {/* Hero: photo gallery + sticky profile card */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="relative overflow-hidden rounded-3xl bg-surface-2 shadow-soft-lg">
            <SafeImage
              src={photo}
              alt={pet.name}
              className="h-80 w-full object-cover sm:h-[30rem]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/75 via-ink-900/10 to-transparent" />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <Badge variant="brand" className="capitalize">{pet.species}</Badge>
              <Badge variant={isAvailable ? 'done' : 'accent'} className="capitalize" dot>
                {pet.status}
              </Badge>
              <Badge variant="default">{listingLabel}</Badge>
            </div>
            {hasScore && !isOwnListing && (
              <div className="absolute right-4 top-4 rounded-2xl bg-ivory/95 px-3 py-2 text-center shadow-soft-md">
                <p className="font-display text-2xl font-extrabold leading-none text-brand-700">
                  {pet.compatibilityScore}%
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink-700">
                  Your match
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
              <h1 className="font-display text-4xl font-extrabold text-white drop-shadow sm:text-5xl">
                {pet.name}
              </h1>
              <p className="mt-1 text-sm font-bold text-white/90">
                {pet.breed} · <span className="capitalize">{pet.gender}</span> · {pet.age}
              </p>
            </div>
          </div>

          {photoList.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photoList.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActivePhoto(i)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    i === activePhoto ? 'border-brand-500' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  aria-label={`Show photo ${i + 1}`}
                >
                  <SafeImage src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <Card variant="elevated" className="space-y-5 lg:sticky lg:top-24">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink-500">
                  Meet
                </p>
                <h2 className="font-display text-3xl font-extrabold text-ink-900">{pet.name}</h2>
                <p className="mt-1 flex items-start gap-1.5 text-sm text-ink-700">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  <span>
                    {pet.city} · by <strong className="text-ink-900">{posterName}</strong>
                  </span>
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-success-50 px-3 py-1.5 text-xs font-extrabold text-success-700">
                {feeLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 rounded-2xl bg-surface-2/60 px-3 py-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-ink-500">{label}</p>
                    <p className="truncate text-sm font-bold capitalize text-ink-900">{value}</p>
                  </div>
                </div>
              ))}
            </div>

            {(pet.personalityTraits || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {pet.personalityTraits.map((tr) => (
                  <span key={tr} className="rounded-full border border-line bg-ivory px-3 py-1 text-xs font-bold text-ink-700">
                    {tr}
                  </span>
                ))}
              </div>
            )}

            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div className={`flex items-center gap-2 rounded-xl px-3 py-2 font-bold ${pet.goodWithChildren ? 'bg-success-50 text-success-700' : 'bg-surface-2/60 text-ink-700'}`}>
                {pet.goodWithChildren ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {pet.goodWithChildren ? 'Good with children' : 'Prefers adult home'}
              </div>
              <div className={`flex items-center gap-2 rounded-xl px-3 py-2 font-bold ${pet.goodWithPets ? 'bg-success-50 text-success-700' : 'bg-surface-2/60 text-ink-700'}`}>
                {pet.goodWithPets ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {pet.goodWithPets ? 'Good with other pets' : 'Best as only pet'}
              </div>
            </div>

            <div className="space-y-3 border-t border-ink-700/10 pt-5">
              {isAvailable && !isOwnListing && hasActiveRequest ? (
                <div className="space-y-2 rounded-2xl border border-line bg-surface-2/60 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-ink-900">
                      You applied to {myRequest.type === 'foster' ? 'foster' : 'adopt'} {pet.name}
                    </p>
                    <Badge variant={myRequest.status === 'approved' ? 'success' : 'accent'} className="capitalize">
                      {myRequest.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-500">Submitted {formatDate(myRequest.createdAt)}</p>
                  {myRequest.status === 'pending' && (
                    <Button size="sm" variant="outline" loading={withdrawing} onClick={handleWithdraw}>
                      Withdraw application
                    </Button>
                  )}
                </div>
              ) : isAvailable && !isOwnListing ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {(pet.listingType === 'adoption' || pet.listingType === 'both') && (
                    <Button
                      size="lg"
                      className={pet.listingType === 'both' ? '' : 'sm:col-span-2'}
                      onClick={() => handleOpenRequest('adopt')}
                      leftIcon={<Heart className="h-4 w-4" />}
                    >
                      Adopt {pet.name}
                    </Button>
                  )}
                  {(pet.listingType === 'foster' || pet.listingType === 'both') && (
                    <Button
                      size="lg"
                      variant="secondary"
                      className={pet.listingType === 'both' ? '' : 'sm:col-span-2'}
                      onClick={() => handleOpenRequest('foster')}
                      leftIcon={<Home className="h-4 w-4" />}
                    >
                      Foster {pet.name}
                    </Button>
                  )}
                </div>
              ) : isOwnListing ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">Your Listing</Badge>
                  <Link to="/dashboard">
                    <Button size="sm" variant="ghost">View applications</Button>
                  </Link>
                  {['available', 'pending'].includes(pet.status) ? (
                    <>
                      <Button size="sm" leftIcon={<CheckCircle2 className="h-4 w-4" />} onClick={() => setCloseStatus('adopted')}>
                        Mark Adopted
                      </Button>
                      <Button size="sm" variant="secondary" leftIcon={<Home className="h-4 w-4" />} onClick={() => setCloseStatus('fostered')}>
                        Mark Fostered
                      </Button>
                      <Button size="sm" variant="outline" leftIcon={<XCircle className="h-4 w-4" />} onClick={() => setCloseStatus('withdrawn')}>
                        Withdraw
                      </Button>
                    </>
                  ) : (
                    <Badge variant="done" className="capitalize">Closed: {pet.status}</Badge>
                  )}
                </div>
              ) : (
                <Badge variant="done" className="capitalize">
                  {pet.status === 'withdrawn' ? 'Listing withdrawn' : `Already ${pet.status}`}
                </Badge>
              )}

              {pet.postedBy?.phone && !isOwnListing && (
                <a href={`tel:${pet.postedBy.phone}`} className="block">
                  <Button size="md" variant="outline" fullWidth leftIcon={<Phone className="h-4 w-4" />}>
                    {callLabel}
                  </Button>
                </a>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Story, care needs, how it works + Why this pet suits you */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <PawPrint className="h-5 w-5 text-brand-500" />
                <h2 className="font-display text-xl font-bold text-ink-900">
                  {pet.name}&apos;s Story
                </h2>
              </div>
            </CardHeader>
            <CardBody className="space-y-4">
              <p className="border-l-4 border-brand-500/40 pl-4 text-sm leading-relaxed text-ink-900">
                {pet.rescueStory ||
                  `${pet.name} is cared for by ${posterName} and ready for a warm home.`}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {careFacts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3 rounded-2xl bg-surface-2/55 px-3 py-2.5">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-ink-500">{label}</p>
                      <p className={`text-sm font-bold text-ink-900 ${label === 'Vaccination' ? 'capitalize' : ''}`}>{value}</p>
                    </div>
                  </div>
                ))}
              </div>
              {pet.specialNeeds && (
                <div className="rounded-xl border border-accent-500/45 bg-accent-50 p-3 text-xs text-ink-900">
                  <strong>Special care notes:</strong> {pet.specialNeeds}
                </div>
              )}
            </CardBody>
          </Card>

          <Card variant="subtle">
            <CardHeader>
              <h2 className="font-display text-xl font-bold text-ink-900">How adopting {pet.name} works</h2>
            </CardHeader>
            <CardBody>
              <ol className="grid gap-3 sm:grid-cols-4">
                {steps.map(({ icon: Icon, title, text }, i) => (
                  <li key={title} className="relative rounded-2xl bg-ivory p-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <p className="mt-2 text-xs font-extrabold text-ink-900">
                      {i + 1}. {title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-ink-700">{text}</p>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>

        {/* Why This Pet Suits You */}
        <Card variant="subtle" className="h-fit lg:col-span-5">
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