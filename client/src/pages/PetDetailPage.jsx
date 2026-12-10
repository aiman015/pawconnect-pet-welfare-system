import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Edit3,
  HeartPulse,
  Mail,
  PawPrint,
  Phone,
  ShieldAlert,
  Siren,
  Syringe,
  Trash2,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import PetFormModal from '../components/pets/PetFormModal';
import WellnessRing from '../components/pets/WellnessRing';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  ErrorState,
  ProgressBar,
  Skeleton,
  Tabs,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { formatDate } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import { getFriendlyErrorMessage } from '../utils/validators';

const VACCINATION_BADGE = {
  up_to_date: { label: 'Vaccinations Up to Date', variant: 'done' },
  due_soon: { label: 'Vaccine Due Soon', variant: 'upcoming' },
  overdue: { label: 'Vaccine Overdue', variant: 'overdue' },
  not_applicable: { label: 'Vaccines N/A', variant: 'sky' },
  unknown: { label: 'Status Unset', variant: 'default' },
};

const PetDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchPet = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/pets/${id}`);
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

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/pets/${id}`);
      toast.success(`${pet?.name || 'Pet'} removed.`);
      navigate('/pets', { replace: true });
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMsg || !pet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Could not load pet profile"
          message={errorMsg || 'Pet profile not found.'}
          onRetry={fetchPet}
        />
        <div className="mt-4 text-center">
          <Link to="/pets">
            <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to My Pets
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const photoUrl = resolveMediaUrl(pet.photo) || IMAGES.PLACEHOLDER;
  const vaccineBadge =
    VACCINATION_BADGE[pet.vaccinationStatus] || VACCINATION_BADGE.unknown;
  const breakdown = pet.wellnessBreakdown || {
    careRoutines: 80,
    vaccinations: 70,
    vetCheckups: 75,
  };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/pets"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-ink-700 transition hover:bg-surface-2 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Pets
        </Link>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
            leftIcon={<Edit3 className="h-4 w-4" />}
          >
            Edit Profile
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setDeleteOpen(true)}
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Hero Pet Card */}
      <Card variant="elevated" padding="p-0" className="overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-4">
            <SafeImage
              src={photoUrl}
              alt={pet.name}
              className="h-72 w-full object-cover md:h-full"
            />
          </div>
          <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
              <div>
                <div className="mb-2 flex flex-wrap gap-2">
                  <Badge variant="brand" className="capitalize">
                    {pet.species}
                  </Badge>
                  <Badge variant={vaccineBadge.variant} dot>
                    {vaccineBadge.label}
                  </Badge>
                </div>
                <h1 className="font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">
                  {pet.name}
                </h1>
                <p className="mt-1 text-sm font-bold text-ink-700">
                  {pet.breed || 'Companion'} ·{' '}
                  <span className="capitalize">{pet.gender}</span> ·{' '}
                  {pet.age || 'Age unset'}
                </p>

                <div className="mt-4 flex flex-wrap gap-3 text-xs font-bold text-ink-900">
                  {pet.weight?.value !== undefined && (
                    <span className="rounded-xl bg-surface-2 px-3 py-1.5">
                      Weight: {pet.weight.value} {pet.weight.unit || 'kg'}
                    </span>
                  )}
                  {pet.color && (
                    <span className="rounded-xl bg-surface-2 px-3 py-1.5">
                      Color: {pet.color}
                    </span>
                  )}
                  {pet.lastCheckupDate && (
                    <span className="rounded-xl bg-surface-2 px-3 py-1.5">
                      Last Checkup: {formatDate(pet.lastCheckupDate)}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-ink-700/10 bg-surface-2/60 p-4 text-center">
                <WellnessRing
                  score={pet.wellnessScore}
                  label={pet.wellnessLabel}
                  size={92}
                  strokeWidth={8}
                />
                <p className="mt-1 text-[11px] font-bold text-ink-700">
                  Wellness Score
                </p>
              </div>
            </div>

            {pet.specialCare && (
              <div className="mt-6 rounded-2xl border border-warmth-100 bg-warmth-50/60 p-4 text-xs leading-relaxed text-ink-900">
                <strong className="font-extrabold">Special Care Notes:</strong>{' '}
                {pet.specialCare}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Detail Tabs */}
      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'overview', label: 'Overview', icon: PawPrint },
          {
            id: 'health',
            label: 'Health & Vaccinations',
            icon: Syringe,
            count: pet.vaccinations?.length || 0,
          },
          { id: 'care', label: 'Care History', icon: Activity },
          { id: 'emergency', label: 'Emergency Info', icon: Siren },
        ]}
      />

      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <h2 className="font-display text-xl font-bold">
                Wellness Breakdown
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <ProgressBar
                value={breakdown.careRoutines}
                label="Care Routines & Tasks"
                variant="success"
              />
              <ProgressBar
                value={breakdown.vaccinations}
                label="Vaccination Currency"
                variant="brand"
              />
              <ProgressBar
                value={breakdown.vetCheckups}
                label="Vet Checkup Recency"
                variant="accent"
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-display text-xl font-bold">
                Allergies &amp; Conditions
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Known Allergies
                </p>
                {pet.allergies?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {pet.allergies.map((item) => (
                      <Badge key={item} variant="danger" size="sm">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-700">No allergies recorded.</p>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Medical Conditions
                </p>
                {pet.medicalConditions?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {pet.medicalConditions.map((item) => (
                      <Badge key={item} variant="accent" size="sm">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-700">
                    No ongoing medical conditions recorded.
                  </p>
                )}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === 'health' && (
        <Card>
          <CardHeader>
            <div>
              <h2 className="font-display text-xl font-bold">
                Vaccination Timeline
              </h2>
              <p className="text-xs text-ink-700">
                Chronological history of administered shots and upcoming due
                dates.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditOpen(true)}
            >
              Update Vaccines
            </Button>
          </CardHeader>
          <CardBody>
            {pet.vaccinations?.length > 0 ? (
              <div className="relative space-y-5 border-l-2 border-brand-500/25 pl-6">
                {pet.vaccinations.map((v, idx) => {
                  const isDueOver =
                    v.nextDueDate && new Date(v.nextDueDate) < new Date();
                  return (
                    <div key={v._id || idx} className="relative">
                      <span
                        className={`absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-ivory ${
                          isDueOver ? 'bg-danger' : 'bg-success-700'
                        }`}
                      />
                      <div className="rounded-2xl border border-ink-700/10 bg-surface-2/50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-bold text-ink-900">
                            {v.name}
                          </h3>
                          <Badge
                            variant={isDueOver ? 'overdue' : 'done'}
                            size="sm"
                          >
                            {isDueOver ? 'Booster Overdue' : 'Recorded'}
                          </Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-4 text-xs font-bold text-ink-700">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 bg-brand-500" />
                            Given: {formatDate(v.date)}
                          </span>
                          {v.nextDueDate && (
                            <span className="inline-flex items-center gap-1">
                              <HeartPulse className="h-3.5 w-3.5 bg-accent-500" />
                              Next Due: {formatDate(v.nextDueDate)}
                            </span>
                          )}
                        </div>
                        {v.notes && (
                          <p className="mt-2 text-xs text-ink-700">{v.notes}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-ink-700">
                No vaccination entries yet. Click &ldquo;Update Vaccines&rdquo;
                to add your pet&apos;s shot history.
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {activeTab === 'care' && (
        <Card>
          <CardHeader>
            <h2 className="font-display text-xl font-bold">
              Care Routine History
            </h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-success-50 p-4">
                <p className="text-xs font-bold text-success-700">Completed</p>
                <p className="mt-1 font-display text-3xl font-bold text-ink-900">
                  {pet.careStats?.completedTasks || 0}
                </p>
              </div>
              <div className="rounded-2xl bg-accent-50 p-4">
                <p className="text-xs font-bold text-ink-900">Upcoming</p>
                <p className="mt-1 font-display text-3xl font-bold text-ink-900">
                  {pet.careStats?.upcomingTasks || 0}
                </p>
              </div>
              <div className="rounded-2xl bg-danger-50 p-4">
                <p className="text-xs font-bold text-danger">Overdue</p>
                <p className="mt-1 font-display text-3xl font-bold text-ink-900">
                  {pet.careStats?.overdueTasks || 0}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-ink-700">
                View daily checklists, monthly calendar dots, and recurring
                reminders in Care Planner.
              </p>
              <Link to="/care-planner">
                <Button size="sm" variant="outline">
                  Open Care Planner
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      )}

      {activeTab === 'emergency' && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card variant="subtle">
            <CardHeader>
              <h2 className="font-display text-xl font-bold text-ink-900">
                Owner Contact Card
              </h2>
            </CardHeader>
            <CardBody className="space-y-2.5 text-sm">
              <p className="font-bold text-ink-900">
                {pet.ownerContact?.name || 'Not specified'}
              </p>
              {pet.ownerContact?.phone && (
                <p className="flex items-center gap-2 text-ink-700">
                  <Phone className="h-4 w-4 text-brand-500" />
                  {pet.ownerContact.phone}
                </p>
              )}
              {pet.ownerContact?.email && (
                <p className="flex items-center gap-2 text-ink-700">
                  <Mail className="h-4 w-4 text-brand-500" />
                  {pet.ownerContact.email}
                </p>
              )}
            </CardBody>
          </Card>

          <Card className="border-danger/25 bg-danger-50/40">
            <CardHeader>
              <div className="flex items-center gap-2 text-danger">
                <ShieldAlert className="h-5 w-5" />
                <h2 className="font-display text-xl font-bold text-ink-900">
                  Emergency Backup Contact
                </h2>
              </div>
            </CardHeader>
            <CardBody className="space-y-2.5 text-sm">
              <p className="font-bold text-ink-900">
                {pet.emergencyContact?.name || 'Not added yet'}
              </p>
              {pet.emergencyContact?.relation && (
                <Badge variant="warmth" size="sm">
                  {pet.emergencyContact.relation}
                </Badge>
              )}
              {pet.emergencyContact?.phone && (
                <p className="flex items-center gap-2 font-bold text-danger">
                  <Phone className="h-4 w-4" />
                  {pet.emergencyContact.phone}
                </p>
              )}
              <div className="pt-2">
                <Link to="/emergency">
                  <Button variant="danger" size="sm">
                    Open Emergency Assistance
                  </Button>
                </Link>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      <PetFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialPet={pet}
        onSaved={(updated) => setPet(updated)}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Remove ${pet.name}?`}
        message="This will remove the pet profile from your active pets list."
        confirmLabel="Yes, Remove"
      />
    </PageTransition>
  );
};

export default PetDetailPage;

