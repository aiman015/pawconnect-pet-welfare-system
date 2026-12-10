import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Home,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Siren,
  Stethoscope,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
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
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/validators';
import { cn } from '../utils/cn';

const DAYS_BY_INDEX = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ClinicDetailPage = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();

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
    setSubmittingReview(true);
    try {
      const res = await api.post(`/clinics/${id}/reviews`, {
        rating: reviewRating,
        comment: reviewComment,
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
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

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
        </div>
      </div>

      {/* Hero Info Card */}
      <Card variant="elevated" padding="p-0" className="overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-5">
            <SafeImage
              src={clinic.images?.[0] || IMAGES.VET_CLINIC}
              alt={clinic.name}
              className="h-72 w-full object-cover md:h-full"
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
                <Badge variant={clinic.isOpenNow ? 'done' : 'default'} size="sm">
                  <Clock className="h-3 w-3" />
                  {clinic.isOpenNow ? 'Open Now' : 'Currently Closed'}
                </Badge>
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
                <StarRating value={clinic.rating || 0} readOnly showValue />
                <span className="text-xs font-bold text-ink-700">
                  ({clinic.numReviews || clinic.reviews?.length || 0} reviews)
                </span>
              </div>

              <div className="mt-4 space-y-2 text-sm text-ink-700">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  <span>{clinic.address}</span>
                </p>
                <p className="flex items-center gap-2 font-bold text-ink-900">
                  <Phone className="h-4 w-4 text-brand-500" />
                  <a href={`tel:${clinic.phone}`} className="hover:underline">
                    {clinic.phone}
                  </a>
                </p>
                {clinic.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-brand-500" />
                    <span>{clinic.email}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-ink-700/10 pt-5">
              <Button
                onClick={() => setBookingOpen(true)}
                leftIcon={<CalendarCheck className="h-4 w-4" />}
              >
                Request Appointment
              </Button>
              <a href={`tel:${clinic.phone}`}>
                <Button
                  variant="outline"
                  leftIcon={<Phone className="h-4 w-4" />}
                >
                  Call Clinic
                </Button>
              </a>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noreferrer"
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
                      {srv.replace('-', ' ')}
                    </Badge>
                  ))}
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
              {(clinic.doctors || []).map((doc, idx) => (
                <div
                  key={doc._id || idx}
                  className="flex items-start gap-3 rounded-2xl border border-ink-700/10 bg-surface-2/50 p-4"
                >
                  <SafeImage
                    src={doc.photo || IMAGES.VET_CLINIC}
                    alt={doc.name}
                    wrapperClassName="h-14 w-14 shrink-0 rounded-2xl border border-ivory shadow-soft-sm"
                    className="h-full w-full object-cover"
                  />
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
              <Badge variant={clinic.isOpenNow ? 'done' : 'default'} size="sm">
                {clinic.isOpenNow ? 'Open Now' : 'Closed'}
              </Badge>
            </CardHeader>
            <CardBody>
              {clinic.isEmergency ? (
                <div className="rounded-2xl border border-danger/25 bg-danger-50 p-4 text-center text-sm font-bold text-danger">
                  Open 24 Hours / 7 Days for Emergency &amp; Trauma Care
                </div>
              ) : (
                <div className="divide-y text-ink-700/10">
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
                            : `${slot.open} – ${slot.close}`}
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

