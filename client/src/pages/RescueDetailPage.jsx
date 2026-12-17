import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Camera,
  Clock,
  Expand,
  HeartHandshake,
  MapPin,
  MessageSquarePlus,
  ShieldPlus,
  Trash2,
  UserCheck,
  UserMinus,
} from 'lucide-react';
import api from '../api/axios';
import ContactActions from '../components/common/ContactActions';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import ReportContentButton from '../components/common/ReportContentButton';
import RescueMap from '../components/rescue/RescueMap';
import RescueTimeline from '../components/rescue/RescueTimeline';
import RescuePhotoLightbox from '../components/rescue/RescuePhotoLightbox';
import { formatRescueAddress } from '../components/rescue/rescueMapShared';
import { shrinkImage } from '../components/ui/FileUpload';
import {
  getPinColor,
  PIN_COLOR_MAP,
  RESCUE_STATUS_STEPS,
  RESCUE_URGENCY_OPTIONS,
} from '../components/rescue/rescueConstants';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  ErrorState,
  FileUpload,
  ProgressBar,
  Select,
  Skeleton,
  Textarea,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../context/NotificationContext';
import { formatCurrency, formatDate, formatRelativeTime } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import {
  getFriendlyErrorMessage,
  isValidImageFile,
} from '../utils/validators';

const RescueDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { refreshNotifications } = useNotifications();

  const [rescue, setRescue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Rescuer/Vet/Shelter/Admin status update panel state
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [statusPhoto, setStatusPhoto] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [claiming, setClaiming] = useState(false);

  // General timeline update comment state
  const [updateText, setUpdateText] = useState('');
  const [updatePhoto, setUpdatePhoto] = useState(null);
  const [postingUpdate, setPostingUpdate] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchCase = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/rescues/${id}`);
      const loaded = res.data?.data?.rescue || null;
      setRescue(loaded);
      if (loaded) {
        const curIdx = RESCUE_STATUS_STEPS.findIndex(
          (s) => s.key === loaded.status
        );
        const nextStep = RESCUE_STATUS_STEPS[curIdx + 1];
        setNextStatus(nextStep ? nextStep.key : '');
      }
    } catch (error) {
      setErrorMsg(getFriendlyErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCase();
  }, [fetchCase]);

  const assignedId = rescue?.assignedRescuer?._id || rescue?.assignedRescuer || '';
  const isMine = Boolean(user?._id && assignedId && String(assignedId) === String(user._id));
  // Same rule as the server: admins, shelters and vets, the assigned rescuer,
  // or any rescuer while nobody has claimed the case yet.
  const canManageStatus =
    ['shelter', 'vet', 'admin'].includes(user?.role) ||
    (user?.role === 'rescuer' && (!assignedId || isMine));
  const claimedBySomeoneElse = Boolean(assignedId && !isMine);
  const reporterId = rescue?.reporter?._id || rescue?.reporter || '';
  // Phone numbers and emails are only sent to responders, the reporter and the
  // assigned rescuer (the server removes them for everyone else).
  const viewerSeesContacts =
    ['rescuer', 'shelter', 'vet', 'admin'].includes(user?.role) ||
    isMine ||
    Boolean(user?._id && String(reporterId) === String(user._id));
  const canClaim = ['rescuer', 'shelter', 'admin'].includes(user?.role);
  const canRelease =
    Boolean(assignedId) && rescue?.status !== 'resolved' && (isMine || user?.role === 'admin');
  // Once a rescuer is working on it, only an admin can delete the case.
  const canDelete =
    user &&
    (user.role === 'admin' ||
      (!assignedId &&
        (rescue?.reporter?._id === user._id || rescue?.reporter === user._id)));

  const currentIdx = RESCUE_STATUS_STEPS.findIndex(
    (s) => s.key === rescue?.status
  );
  const forwardOptions = RESCUE_STATUS_STEPS.slice(currentIdx + 1);

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const res = await api.patch(`/rescues/${id}/assign`);
      setRescue(res.data.data.rescue);
      toast.success('Case assigned to you!');
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setClaiming(false);
    }
  };

  const handleRelease = async () => {
    setReleasing(true);
    try {
      const res = await api.patch(`/rescues/${id}/release`);
      setRescue(res.data.data.rescue);
      setReleaseOpen(false);
      toast.success('Case released. Another rescuer can now claim it.');
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setReleasing(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!nextStatus) {
      toast.error('Please choose the next pipeline stage.');
      return;
    }
    if (statusNote.trim().length > 500) {
      toast.error('Status note cannot exceed 500 characters.');
      return;
    }
    setUpdatingStatus(true);
    try {
      const formData = new FormData();
      formData.append('status', nextStatus);
      if (statusNote.trim()) formData.append('note', statusNote.trim());
      if (statusPhoto instanceof File) formData.append('photo', statusPhoto);

      const res = await api.patch(`/rescues/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const updated = res.data.data.rescue;
      setRescue(updated);
      setStatusNote('');
      setStatusPhoto(null);

      const updatedIdx = RESCUE_STATUS_STEPS.findIndex(
        (s) => s.key === updated.status
      );
      setNextStatus(RESCUE_STATUS_STEPS[updatedIdx + 1]?.key || '');

      toast.success(res.data?.message || 'Status updated!');
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (!updateText.trim()) {
      toast.error('Please write an update message.');
      return;
    }
    if (updateText.trim().length > 1000) {
      toast.error('Update message cannot exceed 1000 characters.');
      return;
    }
    if (updatePhoto) {
      const check = isValidImageFile(updatePhoto, 5);
      if (!check.valid) {
        toast.error(check.error);
        return;
      }
    }
    setPostingUpdate(true);
    try {
      const formData = new FormData();
      formData.append('text', updateText.trim());
      if (updatePhoto instanceof File) formData.append('photo', updatePhoto);

      const res = await api.post(`/rescues/${id}/updates`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setRescue(res.data.data.rescue);
      setUpdateText('');
      setUpdatePhoto(null);
      toast.success('Timeline update posted!');
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setPostingUpdate(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/rescues/${id}`);
      toast.success('Rescue case removed.');
      navigate('/rescue', { replace: true });
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setDeleting(false);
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

  if (errorMsg || !rescue) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Could not load rescue case"
          message={errorMsg || 'Rescue case not found.'}
          onRetry={fetchCase}
        />
      </div>
    );
  }

  const photos =
    rescue.photos?.length > 0 ? rescue.photos : [IMAGES.PLACEHOLDER];
  const pinColorKey = getPinColor(rescue);
  const pinMeta = PIN_COLOR_MAP[pinColorKey] || PIN_COLOR_MAP.orange;
  const urgencyMeta =
    RESCUE_URGENCY_OPTIONS.find((u) => u.value === rescue.urgency) ||
    RESCUE_URGENCY_OPTIONS[1];
  const coords = rescue.location?.coordinates || [73.0479, 33.6844];

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/rescue"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-ink-700 hover:bg-surface-2 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Rescue Cases
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <ReportContentButton
            targetType="rescue"
            ownerId={rescue.reporter}
            targetId={rescue._id}
            targetTitle={`${rescue.animalType} rescue (${rescue.location?.city || ''})`}
          />
          {canClaim && !rescue.assignedRescuer && rescue.status !== 'resolved' && (
            <Button
              size="sm"
              loading={claiming}
              onClick={handleClaim}
              leftIcon={<ShieldPlus className="h-4 w-4" />}
            >
              Claim Case
            </Button>
          )}
          {canRelease && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReleaseOpen(true)}
              leftIcon={<UserMinus className="h-4 w-4" />}
            >
              Release Case
            </Button>
          )}
          {canDelete && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Hero Summary + Photo Gallery */}
      <Card variant="elevated" padding="p-0" className="overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="space-y-2 bg-surface-2/40 p-3 md:col-span-5">
            <button
              type="button"
              onClick={() => {
                setLightboxIndex(0);
                setLightboxOpen(true);
              }}
              className="group relative block w-full overflow-hidden rounded-2xl"
            >
              <SafeImage
                src={resolveMediaUrl(photos[0])}
                alt={`${rescue.animalType} rescue`}
                className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-xl bg-ink-900/80 px-2.5 py-1 text-xs font-bold bg-ivory">
                <Expand className="h-3.5 w-3.5" />
                View Gallery
              </span>
            </button>

            {photos.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {photos.slice(1, 5).map((p, idx) => (
                  <button
                    key={p + idx}
                    type="button"
                    onClick={() => {
                      setLightboxIndex(idx + 1);
                      setLightboxOpen(true);
                    }}
                    className="overflow-hidden rounded-xl border border-ink-700/10"
                  >
                    <SafeImage
                      src={resolveMediaUrl(p)}
                      alt={`Rescue view ${idx + 2}`}
                      className="h-16 w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between space-y-4 p-6 sm:p-8 md:col-span-7">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant={pinMeta.badgeVariant} dot>
                  {pinMeta.label}
                </Badge>
                <Badge variant={urgencyMeta.badgeVariant}>
                  {urgencyMeta.label} Urgency
                </Badge>
                <Badge variant="subtle" className="capitalize">
                  {rescue.gender} · Est. {rescue.estimatedAge}
                </Badge>
              </div>

              <h1 className="font-display text-3xl font-extrabold capitalize text-ink-900">
                {rescue.animalType} · {rescue.condition.replace(/-/g, ' ')}
              </h1>

              <p className="flex items-start gap-2 text-sm font-semibold text-ink-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <span>
                  {formatRescueAddress(rescue.location)}
                </span>
              </p>

              <p className="text-sm leading-relaxed text-ink-900">
                {rescue.description}
              </p>
            </div>

            <div className="grid gap-3 rounded-2xl bg-surface-2/60 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-extrabold text-ink-700">Reported By</p>
                <p className="mt-0.5 font-bold text-ink-900">
                  {rescue.reporterContact?.name || rescue.reporter?.name}
                </p>
                <ContactActions
                  className="mt-1"
                  size="sm"
                  phone={rescue.reporterContact?.phone}
                  email={rescue.reporterContact?.email}
                  message={`Hi, I'm contacting you about the ${rescue.animalType} rescue you reported on PawConnect.`}
                  emailSubject="PawConnect rescue report"
                />
                {!viewerSeesContacts && (
                  <p className="mt-1 text-[11px] text-ink-500">
                    Contact details are shared with rescuers, shelters and vets only.
                  </p>
                )}
              </div>

              <div>
                <p className="font-extrabold text-ink-700">Assigned Rescuer</p>
                {rescue.assignedRescuer ? (
                  <>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-success-700">
                      <UserCheck className="h-3.5 w-3.5" />
                      {rescue.assignedRescuer.name}
                    </p>
                    <ContactActions
                      className="mt-1"
                      size="sm"
                      phone={rescue.assignedRescuer.phone}
                      message={`Hi ${rescue.assignedRescuer.name}, I'm following up on the ${rescue.animalType} rescue on PawConnect.`}
                    />
                  </>
                ) : (
                  <p className="mt-0.5 font-semibold text-brand-500">
                    Awaiting rescuer assignment
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 7-Stage Status Stepper */}
      <Card>
        <CardHeader>
          <div>
            <h2 className="font-display text-xl font-bold text-ink-900">
              Rescue Status Pipeline
            </h2>
            <p className="text-xs text-ink-700">
              Spotted {formatDate(rescue.dateTime || rescue.createdAt)} · last updated{' '}
              {formatRelativeTime(rescue.updatedAt).toLowerCase()}
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <RescueTimeline currentStatus={rescue.status} />
        </CardBody>
      </Card>

      {/* Main Grid: Updates + Status Panel + Map */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Rescuer / Vet / Shelter / Admin Status Update Panel */}
          {claimedBySomeoneElse && user?.role === 'rescuer' && rescue.status !== 'resolved' && (
            <Card variant="subtle">
              <CardBody className="flex items-start gap-3">
                <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                <p className="text-sm text-ink-700">
                  <strong className="text-ink-900">
                    {rescue.assignedRescuer?.name || 'Another rescuer'}
                  </strong>{' '}
                  is handling this case, so only they, a shelter, a vet or an admin can move it
                  along. You can still post timeline updates.
                </p>
              </CardBody>
            </Card>
          )}

          {canManageStatus && rescue.status !== 'resolved' && (
            <Card variant="subtle">
              <CardHeader>
                <div>
                  <Badge variant="brand" size="sm" className="mb-1">
                    Responder Controls
                  </Badge>
                  <h2 className="font-display text-xl font-bold text-ink-900">
                    Advance Rescue Pipeline
                  </h2>
                </div>
              </CardHeader>
              <CardBody>
                <form onSubmit={handleStatusUpdate} className="space-y-4">
                  <Select
                    label="Next Pipeline Stage (forward moves only)"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    options={forwardOptions.map((s) => ({
                      value: s.key,
                      label: s.label,
                    }))}
                  />
                  <Textarea
                    label="Status Note"
                    rows={2}
                    maxLength={500}
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="e.g., Transported safely to clinic, X-ray scheduled..."
                  />
                  <FileUpload
                    label="Attach Progress Photo (optional)"
                    value={statusPhoto}
                    onChange={setStatusPhoto}
                  />
                  <Button
                    type="submit"
                    fullWidth
                    loading={updatingStatus}
                    disabled={!nextStatus}
                  >
                    {updatingStatus ? 'Updating Pipeline…' : 'Update Rescue Status'}
                  </Button>
                </form>
              </CardBody>
            </Card>
          )}

          {/* Case Updates Timeline */}
          <Card>
            <CardHeader>
              <h2 className="font-display text-xl font-bold text-ink-900">
                Case Updates Feed
              </h2>
            </CardHeader>
            <CardBody className="space-y-5">
              {isAuthenticated && (
                <form
                  onSubmit={handlePostUpdate}
                  className="space-y-3 rounded-2xl border border-ink-700/10 bg-surface-2/45 p-4"
                >
                  <Textarea
                    label="Post a Timeline Note"
                    rows={2}
                    maxLength={1000}
                    value={updateText}
                    onChange={(e) => setUpdateText(e.target.value)}
                    placeholder="Share sighting details, recovery progress, or transport updates..."
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Styled photo picker; big phone photos are made smaller automatically. */}
                    <div className="flex min-w-0 items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink-900 transition hover:border-brand-300">
                        <Camera className="h-3.5 w-3.5 text-brand-600" />
                        {updatePhoto ? 'Change photo' : 'Add photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={async (e) => {
                            const input = e.target;
                            let file = input.files?.[0] || null;
                            input.value = '';
                            if (
                              file &&
                              file.size > 5 * 1024 * 1024 &&
                              file.type.startsWith('image/') &&
                              file.type !== 'image/gif'
                            ) {
                              try {
                                file = await shrinkImage(file, 5);
                              } catch {
                                // keep it; the size check on posting explains the problem
                              }
                            }
                            setUpdatePhoto(file);
                          }}
                        />
                      </label>
                      {updatePhoto && (
                        <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink-700">
                          <span className="truncate">{updatePhoto.name}</span>
                          <button
                            type="button"
                            onClick={() => setUpdatePhoto(null)}
                            className="shrink-0 font-bold text-danger hover:underline"
                          >
                            Remove
                          </button>
                        </span>
                      )}
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      loading={postingUpdate}
                      leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
                    >
                      Post Update
                    </Button>
                  </div>
                </form>
              )}

              {rescue.updates?.length > 0 ? (
                <div className="space-y-3">
                  {rescue.updates.map((upd, idx) => (
                    <div
                      key={upd._id || idx}
                      className="rounded-2xl border border-ink-700/10 bg-ivory p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-ink-900">
                          {upd.authorName || 'Responder'}{' '}
                          {upd.authorRole && (
                            <Badge variant="subtle" size="sm" className="ml-1">
                              {upd.authorRole}
                            </Badge>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1 text-ink-700">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(upd.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-ink-900">{upd.text}</p>
                      {upd.photo && (
                        <SafeImage
                          src={resolveMediaUrl(upd.photo)}
                          alt="Case update"
                          className="mt-3 max-h-56 w-full rounded-xl object-cover"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-700">
                  No additional timeline notes yet. Status transitions and field
                  updates appear here.
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Right Column: Map + Donation Placeholder + History */}
        <div className="space-y-6 lg:col-span-5">
          <RescueMap
            rescues={[rescue]}
            center={[coords[1], coords[0]]}
            zoom={14}
            heightClass="h-64"
            showLegend={false}
          />

          {Number(rescue.donation?.target) > 0 && (
            <Card className="border-accent-500/40 bg-accent-50/70 dark:bg-accent-700/15">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <HeartHandshake className="h-5 w-5 text-brand-500" />
                  <h3 className="font-display text-lg font-bold text-ink-900">
                    Medical Treatment Fund
                  </h3>
                </div>
              </CardHeader>
              <CardBody className="space-y-3">
                {rescue.donation.treatmentRequired && (
                  <p className="text-xs text-ink-700">
                    <strong>Treatment:</strong> {rescue.donation.treatmentRequired}
                  </p>
                )}
                <ProgressBar
                  value={rescue.donation.collected}
                  max={rescue.donation.target}
                  label={`${formatCurrency(rescue.donation.collected)} raised of ${formatCurrency(rescue.donation.target)}`}
                  variant="accent"
                />
                <Link to="/donate" className="block pt-1">
                  <Button variant="outline" size="sm" fullWidth>
                    Support Treatment Campaigns
                  </Button>
                </Link>
              </CardBody>
            </Card>
          )}

          {/* Status History Log */}
          <Card>
            <CardHeader>
              <h3 className="font-display text-lg font-bold text-ink-900">
                Status History Log
              </h3>
            </CardHeader>
            <CardBody className="space-y-3">
              {(rescue.statusHistory || []).map((entry, idx) => (
                <div
                  key={entry._id || idx}
                  className="border-l-2 success pl-3 text-xs"
                >
                  <p className="font-extrabold capitalize text-ink-900">
                    {entry.status.replace(/-/g, ' ')}
                  </p>
                  <p className="text-ink-700">{entry.note}</p>
                  <p className="mt-0.5 text-[11px] text-ink-700/80">
                    {entry.updatedByName || 'Member'} · {formatDate(entry.at)}
                  </p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>

      <RescuePhotoLightbox
        photos={photos}
        isOpen={lightboxOpen}
        initialIndex={lightboxIndex}
        onClose={() => setLightboxOpen(false)}
      />

      <ConfirmDialog
        isOpen={releaseOpen}
        onClose={() => setReleaseOpen(false)}
        onConfirm={handleRelease}
        loading={releasing}
        variant="info"
        title="Release this case?"
        message="It goes back to the unclaimed list so another rescuer can take it, and the reporter is told. Use this if you can't reach the animal."
        confirmLabel="Release Case"
      />
      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Rescue Report?"
        message="This will permanently remove this rescue case."
        confirmLabel="Delete Case"
      />
    </PageTransition>
  );
};

export default RescueDetailPage;

