import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Home,
  Info,
  Mail,
  Pencil,
  MapPin,
  Phone,
  ShieldCheck,
  Siren,
  Stethoscope,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import ClinicPhoto from '../components/vets/ClinicPhoto';
import ReportContentButton from '../components/common/ReportContentButton';
import ClinicMap from '../components/vets/ClinicMap';
import AppointmentModal from '../components/vets/AppointmentModal';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  Skeleton,
  StarRating,
  Textarea,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/formatters';
import { formatTime12h, getFriendlyErrorMessage } from '../utils/validators';
import {
  getClinicContactLink,
  getClinicDirectionsUrl,
  getClinicInitials,
  getClinicTelHref,
  hasListedHours,
} from '../utils/clinicContact';
import { cn } from '../utils/cn';

const DAYS_BY_INDEX = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ClinicDetailPage = () => {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();

  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchClinic = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/clinics/${id}`);
      setClinic(res.data?.data?.clinic || null);
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchClinic();
  }, [fetchClinic]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in to post a clinic review.');
      return;
    }
    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      toast.error('Please choose a rating from 1 to 5 stars.');
      return;
    }
    if (reviewComment.trim() && reviewComment.trim().length < 5) {
      toast.error('Please write at least 5 characters, or leave the comment empty.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post(`/clinics/${id}/reviews`, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setClinic(res.data?.data?.clinic);
      setReviewComment('');
      toast.success('Review submitted! Thank you for helping other pet parents.');
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-72 w-full rounded-3xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMsg || !clinic) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Could not load clinic"
          message={errorMsg || 'Clinic not found.'}
          onRetry={fetchClinic}
        />
      </div>
    );
  }

  const todayLabel = DAYS_BY_INDEX[new Date().getDay()];
  const coords = clinic.location?.coordinates || [73.0551, 33.7215];
  const [lng, lat] = coords;
  const directionsUrl = getClinicDirectionsUrl(clinic);
  const contact = getClinicContactLink(clinic);
  const tel = getClinicTelHref(clinic);
  const listedHours = hasListedHours(clinic);

  // Who is looking: the vet who owns this clinic sees a preview with an Edit button,
  // an admin sees a review link, everyone else can book and report.
  const ownerId = clinic.owner?._id || clinic.owner;
  const isOwner = Boolean(user?._id) && String(ownerId) === String(user._id);
  const isAdmin = user?.role === 'admin';
  const canBook = !isOwner && !isAdmin;
  const editLink = `/vet-console?tab=clinic&clinic=${clinic._id}`;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/vets"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-ink-700 hover:bg-surface-2 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vet Finder
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {isOwner ? (
            <Link to={editLink}>
              <Button size="md" leftIcon={<Pencil className="h-4 w-4" />}>
                Edit this clinic
              </Button>
            </Link>
          ) : isAdmin ? (
            <Link to="/dashboard/admin">
              <Button size="md" variant="outline" leftIcon={<ShieldCheck className="h-4 w-4" />}>
                Review in Admin Console
              </Button>
            </Link>
          ) : (
            <>
              <ReportContentButton
                targetType="clinic"
                targetId={clinic._id}
                targetTitle={clinic.name}
              />
              <Button
                size="md"
                onClick={() => setBookingOpen(true)}
                leftIcon={<CalendarCheck className="h-4 w-4" />}
              >
                Request Appointment
              </Button>
            </>
          )}
        </div>
      </div>

      {isOwner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-300 bg-brand-50 px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
            <Info className="h-4 w-4 shrink-0 text-brand-600" />
            Preview: this is your clinic, shown the way pet owners see it.
            {!clinic.isVerified && ' It shows as not confirmed until an admin verifies it.'}
          </p>
          <Link to={editLink} className="text-sm font-extrabold text-brand-700 hover:underline">
            Edit in Vet Console →
          </Link>
        </div>
      )}

      {/* Hero Info Card */}
      <Card variant="elevated" padding="p-0" className="overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-5">
            <ClinicPhoto
              clinic={clinic}
              loading="eager"
              width={960}
              className="h-56 w-full md:h-full md:min-h-[18rem]"
              fallback={
              <div
                aria-hidden="true"
                className="flex h-56 w-full flex-col items-center justify-center bg-gradient-to-br from-[#0E2F27] via-[#14463A] to-[#1F6F5C] text-white md:h-full md:min-h-[18rem]"
              >
                <span className="font-display text-6xl font-bold tracking-wide">
                  {getClinicInitials(clinic.name)}
                </span>
                <span className="mt-3 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                  {clinic.area ? `${clinic.area} · ` : ''}
                  {clinic.city}
                </span>
              </div>
              }
            />
          </div>
          <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                {clinic.isVerified && (
                  <Badge variant="success" size="sm">
                    <ShieldCheck className="h-3 w-3" /> Verified Clinic
                  </Badge>
                )}
                {clinic.isEmergency && (
                  <Badge variant="danger" size="sm" dot>
                    <Siren className="h-3 w-3" /> 24/7 Emergency
                  </Badge>
                )}
                {listedHours ? (
                  <Badge variant={clinic.isOpenNow ? 'done' : 'default'} size="sm">
                    <Clock className="h-3 w-3" />
                    {clinic.isOpenNow ? 'Open Now' : 'Currently Closed'}
                  </Badge>
                ) : (
                  <Badge variant="default" size="sm">
                    <Clock className="h-3 w-3" /> Hours not listed – call ahead
                  </Badge>
                )}
                {clinic.homeVisit && (
                  <Badge variant="sky" size="sm">
                    <Home className="h-3 w-3" /> Home Visits
                  </Badge>
                )}
              </div>

              <h1 className="font-display text-3xl font-extrabold text-ink-900">
                {clinic.name}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                {(clinic.numReviews || clinic.reviews?.length || 0) > 0 ? (
                  <>
                    <StarRating value={clinic.rating || 0} readOnly showValue />
                    <span className="text-xs font-bold text-ink-700">
                      ({clinic.numReviews || clinic.reviews?.length} reviews)
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-bold text-ink-700">
                    No reviews yet – be the first to review this clinic
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-2 text-sm text-ink-700">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  <span>{clinic.address}</span>
                </p>
                {clinic.phone ? (
                  <p className="flex items-center gap-2 font-bold text-ink-900">
                    <Phone className="h-4 w-4 text-brand-500" />
                    <a href={tel} className="hover:underline">
                      {clinic.phone}
                    </a>
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-ink-700">
                    <Phone className="h-4 w-4 text-brand-500" />
                    <span>
                      Phone not listed here –{' '}
                      <a
                        href={contact.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-brand-500 hover:underline"
                      >
                        find it on the {contact.kind === 'maps' ? 'Google Maps listing' : 'contact page'}
                      </a>
                    </span>
                  </p>
                )}
                {clinic.website && (
                  <p className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-brand-500" />
                    <a
                      href={contact.kind === 'website' ? contact.href : clinic.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all font-semibold text-brand-500 hover:underline"
                    >
                      {clinic.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </a>
                  </p>
                )}
                {clinic.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-brand-500" />
                    <span>{clinic.email}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-ink-700/10 pt-5">
              {canBook && (
                <Button
                  onClick={() => setBookingOpen(true)}
                  leftIcon={<CalendarCheck className="h-4 w-4" />}
                >
                  Request Appointment
                </Button>
              )}
              {tel && (
                <a href={tel}>
                  <Button
                    variant="outline"
                    leftIcon={<Phone className="h-4 w-4" />}
                  >
                    Call Clinic
                  </Button>
                </a>
              )}
              <a
                href={contact.href}
                target="_blank"
                rel="noopener noreferrer"
                title={contact.description}
              >
                <Button
                  variant="outline"
                  leftIcon={
                    contact.kind === 'website' ? (
                      <Globe className="h-4 w-4" />
                    ) : (
                      <ExternalLink className="h-4 w-4" />
                    )
                  }
                >
                  {contact.label}
                </Button>
              </a>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="ghost"
                  rightIcon={<ExternalLink className="h-4 w-4" />}
                >
                  Directions
                </Button>
              </a>
            </div>
          </div>
        </div>
      </Card>

      {!clinic.isVerified && !isOwner && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-accent-500/40 bg-accent-50 p-3.5 text-xs text-ink-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" />
          <p>
            This listing comes from public sources and has not been confirmed by
            the clinic yet. Please call or check the clinic&apos;s own page before
            visiting. Clinic owners can manage their listing from the Vet Console.
          </p>
        </div>
      )}

      {/* Services, Species & Timings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="font-display text-xl font-bold text-ink-900">
                Services &amp; Species Treated
              </h2>
            </CardHeader>
            <CardBody className="space-y-5">
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Available Services
                </p>
                <div className="flex flex-wrap gap-2">
                  {(clinic.services || []).map((srv) => (
                    <Badge key={srv} variant="brand" className="capitalize">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {srv.replace(/-/g, ' ')}
                    </Badge>
                  ))}
                  {(clinic.services || []).length === 0 && (
                    <span className="text-xs text-ink-700">
                      Services not listed yet – contact the clinic.
                    </span>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Pet Types Treated
                </p>
                <div className="flex flex-wrap gap-2">
                  {(clinic.petTypesTreated || []).map((sp) => (
                    <Badge key={sp} variant="success" className="capitalize">
                      {sp}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Doctors */}
          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink-900">
                <Stethoscope className="h-5 w-5 text-brand-500" />
                Veterinary Doctors ({clinic.doctors?.length || 0})
              </h2>
            </CardHeader>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              {(clinic.doctors || []).length === 0 && (
                <p className="text-xs text-ink-700 sm:col-span-2">
                  No doctors are listed for this clinic yet. You can still
                  request an appointment with any available doctor.
                </p>
              )}
              {(clinic.doctors || []).map((doc, idx) => (
                <div
                  key={doc._id || idx}
                  className="flex items-start gap-3 rounded-2xl border border-ink-700/10 bg-surface-2/50 p-4"
                >
                  {doc.photo ? (
                    <SafeImage
                      src={doc.photo}
                      alt={doc.name}
                      wrapperClassName="h-14 w-14 shrink-0 rounded-2xl border border-ivory shadow-soft-sm"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 font-display text-lg font-bold text-brand-500"
                    >
                      {getClinicInitials(doc.name.replace(/^(prof\.?\s*)?dr\.?\s*/i, ''))}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-ink-900">
                      {doc.name}
                    </h3>
                    <p className="text-xs font-extrabold text-brand-500">
                      {doc.specialization}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-700">
                      {doc.qualification}
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-success-700">
                      {doc.availability}
                    </p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        {/* Timings & Map */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <h2 className="font-display text-xl font-bold text-ink-900">
                Opening Hours
              </h2>
              {listedHours && (
                <Badge variant={clinic.isOpenNow ? 'done' : 'default'} size="sm">
                  {clinic.isOpenNow ? 'Open Now' : 'Closed'}
                </Badge>
              )}
            </CardHeader>
            <CardBody>
              {clinic.isEmergency ? (
                <div className="rounded-2xl border border-danger/25 bg-danger-50 p-4 text-center text-sm font-bold text-danger">
                  Open 24 Hours / 7 Days for Emergency &amp; Trauma Care
                </div>
              ) : !listedHours ? (
                <p className="rounded-2xl bg-surface-2/60 p-4 text-center text-xs font-semibold text-ink-700">
                  Opening hours are not listed. Please call or check the
                  clinic&apos;s contact page before visiting.
                </p>
              ) : (
                <div className="divide-y divide-ink-700/10">
                  {(clinic.timings || []).map((slot) => {
                    const isToday = slot.day === todayLabel;
                    return (
                      <div
                        key={slot.day}
                        className={cn(
                          'flex items-center justify-between py-2 text-xs font-bold',
                          isToday
                            ? 'rounded-lg bg-brand-50 px-2.5 text-brand-500'
                            : 'text-ink-900'
                        )}
                      >
                        <span>
                          {slot.day} {isToday && '(Today)'}
                        </span>
                        <span>
                          {slot.isClosed
                            ? 'Closed'
                            : slot.open === '00:00' && slot.close === '23:59'
                            ? 'Open 24 hours'
                            : `${formatTime12h(slot.open)} – ${formatTime12h(slot.close)}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          <ClinicMap
            clinics={[clinic]}
            center={[lat, lng]}
            zoom={14}
            heightClass="h-72"
          />
        </div>
      </div>

      {/* Reviews */}
      <Card>
        <CardHeader>
          <div>
            <h2 className="font-display text-xl font-bold text-ink-900">
              Pet Parent Reviews
            </h2>
            <p className="text-xs text-ink-700">
              Share your experience to help local families choose great vet care.
            </p>
          </div>
        </CardHeader>
        <CardBody className="grid gap-8 lg:grid-cols-12">
          {isOwner ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface-2/45 p-6 text-center lg:col-span-5">
              <Info className="h-5 w-5 text-brand-600" />
              <p className="text-sm font-bold text-ink-900">You can&apos;t review your own clinic.</p>
              <p className="text-xs text-ink-500">Reviews here come only from pet parents who visited.</p>
            </div>
          ) : (
          <form
            onSubmit={handleSubmitReview}
            className="space-y-4 rounded-2xl border border-ink-700/10 bg-surface-2/45 p-5 lg:col-span-5"
          >
            <h3 className="font-display text-lg font-bold text-ink-900">
              Leave a Review
            </h3>
            <div>
              <p className="mb-1 text-xs font-bold text-ink-700">Your Rating</p>
              <StarRating
                value={reviewRating}
                onChange={setReviewRating}
                size="lg"
                showValue
              />
            </div>
            <Textarea
              label="Comment"
              rows={3}
              maxLength={500}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="How was the doctor, cleanliness, and care?"
            />
            <Button
              type="submit"
              fullWidth
              loading={submittingReview}
              disabled={!isAuthenticated}
            >
              {isAuthenticated ? 'Submit Review' : 'Sign in to Review'}
            </Button>
          </form>
          )}

          <div className="space-y-3 lg:col-span-7">
            {clinic.reviews?.length > 0 ? (
              clinic.reviews.map((rev, idx) => (
                <div
                  key={rev._id || idx}
                  className="rounded-2xl border border-ink-700/10 bg-ivory p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-ink-900">
                      {rev.userName || 'Pet Parent'}
                    </p>
                    <span className="text-xs text-ink-700">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                  <StarRating value={rev.rating} readOnly size="sm" className="mt-1" />
                  {rev.comment && (
                    <p className="mt-2 text-xs leading-relaxed text-ink-700">
                      {rev.comment}
                    </p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-sm text-ink-700">
                No reviews yet. Be the first to review {clinic.name}!
              </p>
            )}
          </div>
        </CardBody>
      </Card>

      <AppointmentModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        clinic={clinic}
      />
    </PageTransition>
  );
};

export default ClinicDetailPage;

