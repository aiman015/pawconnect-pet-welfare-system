import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Award,
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  HeartHandshake,
  MapPin,
  Plus,
  Settings,
  Siren,
  Sparkles,
  Stethoscope,
  Syringe,
  Users,
  X,
} from 'lucide-react';
import api from '../api/axios';
import AdoptablePetFormModal from '../components/adoption/AdoptablePetFormModal';
import AdoptionPreferencesModal from '../components/adoption/AdoptionPreferencesModal';
import ReceivedApplicationsPanel from '../components/adoption/ReceivedApplicationsPanel';
import MyAppointmentsSection from '../components/appointments/MyAppointmentsSection';
import MyReportsCard from '../components/reports/MyReportsCard';
import ReportsAboutMyContentCard from '../components/reports/ReportsAboutMyContentCard';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import PageHeader from '../components/layout/PageHeader';
import WellnessRing from '../components/pets/WellnessRing';
import { RESCUE_STATUS_STEPS } from '../components/rescue/rescueConstants';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  ProgressBar,
  SkeletonCard,
  StatCard,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { ROLE_DASHBOARD_VIEWS } from '../data/roleDashboardConfig';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../hooks/useAuth';
import usePolling from '../hooks/usePolling';
import { formatCurrency, formatDate } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import { getFriendlyErrorMessage } from '../utils/validators';
import AdminDashboardPage from './AdminDashboardPage';

const getTimeGreeting = () => {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
};

const TONE_MAP = {
  brand: 'brand',
  success: 'success',
  accent: 'accent',
  sky: 'info',
  danger: 'danger',
  warmth: 'warmth',
};

const parseNumericForStatCard = (rawVal) => {
  if (typeof rawVal === 'number') return { value: rawVal, prefix: '', suffix: '' };
  const s = String(rawVal || '0');
  if (s.includes('/') || s === '—' || /[a-z]{3,}/i.test(s.replace(/Rs\./i, ''))) {
    return { value: s, prefix: '', suffix: '' };
  }
  const hasPercent = s.endsWith('%');
  const hasHours = s.endsWith('h');
  const hasRs = s.startsWith('Rs.');
  const num = Number(s.replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(num)) return { value: s, prefix: '', suffix: '' };
  return {
    value: num,
    prefix: hasRs ? 'Rs. ' : '',
    suffix: hasPercent ? '%' : hasHours ? 'h' : '',
  };
};

const DashboardHomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const roleKey = user?.role || 'owner';

  const isOwner = roleKey === 'owner';
  const isRescuer = roleKey === 'rescuer';
  const isAdopter = roleKey === 'adopter';
  const isShelter = roleKey === 'shelter';
  const isDonor = roleKey === 'donor';
  // Volunteer is merged into the single Rescuer / Volunteer role
  const isVolunteer = isRescuer;
  const isVet = roleKey === 'vet';
  const isAdmin = roleKey === 'admin';

  const view = ROLE_DASHBOARD_VIEWS[roleKey] || ROLE_DASHBOARD_VIEWS.owner;

  const [ownerLoading, setOwnerLoading] = useState(isOwner);
  const [ownerError, setOwnerError] = useState('');
  const [ownerStats, setOwnerStats] = useState(null);
  const [ownerPets, setOwnerPets] = useState([]);
  const [ownerTasks, setOwnerTasks] = useState([]);
  const [ownerAppointments, setOwnerAppointments] = useState([]);

  const [rescuerLoading, setRescuerLoading] = useState(isRescuer);
  const [rescuerError, setRescuerError] = useState('');
  const [allRescues, setAllRescues] = useState([]);
  const [busyCaseId, setBusyCaseId] = useState('');

  const [adopterLoading, setAdopterLoading] = useState(isAdopter);
  const [adopterError, setAdopterError] = useState('');
  const [myRequests, setMyRequests] = useState([]);
  const [recommendedPets, setRecommendedPets] = useState([]);
  const [prefsModalOpen, setPrefsModalOpen] = useState(false);

  // Owners can list pets for adoption too: their received applications + post modal
  const [ownerReceivedRequests, setOwnerReceivedRequests] = useState([]);
  const [ownerPostOpen, setOwnerPostOpen] = useState(false);

  const [shelterLoading, setShelterLoading] = useState(isShelter);
  const [shelterError, setShelterError] = useState('');
  const [shelterPets, setShelterPets] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [shelterCampaigns, setShelterCampaigns] = useState([]);
  const [shelterOpportunities, setShelterOpportunities] = useState([]);
  const [postAdoptOpen, setPostAdoptOpen] = useState(false);

  const [vetLoading, setVetLoading] = useState(isVet);
  const [vetError, setVetError] = useState('');
  const [vetClinics, setVetClinics] = useState([]);
  const [vetAppointments, setVetAppointments] = useState([]);

  const [donorLoading, setDonorLoading] = useState(isDonor);
  const [donorError, setDonorError] = useState('');
  const [donorSummary, setDonorSummary] = useState({});
  const [myDonations, setMyDonations] = useState([]);
  const [activeCampaigns, setActiveCampaigns] = useState([]);

  const [volunteerLoading, setVolunteerLoading] = useState(isVolunteer);
  const [volunteerError, setVolunteerError] = useState('');
  const [volunteerHistory, setVolunteerHistory] = useState({});
  const [openOpportunities, setOpenOpportunities] = useState([]);

  const fetchOwnerDashboard = useCallback(async () => {
    if (!isOwner) return;
    setOwnerLoading(true);
    setOwnerError('');
    try {
      const [statsRes, tasksRes, apptRes] = await Promise.all([
        api.get('/tasks/stats'),
        api.get('/tasks'),
        api.get('/appointments/my'),
      ]);
      setOwnerStats(statsRes.data?.data?.stats || {});
      setOwnerPets(statsRes.data?.data?.pets || []);
      setOwnerTasks(tasksRes.data?.data?.tasks || []);
      setOwnerAppointments(apptRes.data?.data?.appointments || []);
      try {
        const recvRes = await api.get('/adoptions/requests/received');
        setOwnerReceivedRequests(recvRes.data?.data?.requests || []);
      } catch {
        setOwnerReceivedRequests([]);
      }
    } catch (error) {
      setOwnerError(getFriendlyErrorMessage(error));
    } finally {
      setOwnerLoading(false);
    }
  }, [isOwner]);

  const fetchRescuerDashboard = useCallback(async () => {
    if (!isRescuer) return;
    setRescuerLoading(true);
    setRescuerError('');
    try {
      const res = await api.get('/rescues', { params: { limit: 30 } });
      setAllRescues(res.data?.data?.rescues || []);
    } catch (error) {
      setRescuerError(getFriendlyErrorMessage(error));
    } finally {
      setRescuerLoading(false);
    }
  }, [isRescuer]);

  const fetchAdopterDashboard = useCallback(async () => {
    if (!isAdopter) return;
    setAdopterLoading(true);
    setAdopterError('');
    try {
      const [reqRes, recRes] = await Promise.all([
        api.get('/adoptions/requests/mine'),
        api.get('/adoptions/recommended'),
      ]);
      setMyRequests(reqRes.data?.data?.requests || []);
      setRecommendedPets(recRes.data?.data?.pets || []);
    } catch (error) {
      setAdopterError(getFriendlyErrorMessage(error));
    } finally {
      setAdopterLoading(false);
    }
  }, [isAdopter]);

  // Background refresh (no skeleton flicker) so statuses changed by owners/vets show up
  const refreshAdopterSilently = useCallback(async () => {
    if (!isAdopter) return;
    try {
      const [reqRes, recRes] = await Promise.all([
        api.get('/adoptions/requests/mine'),
        api.get('/adoptions/recommended'),
      ]);
      setMyRequests(reqRes.data?.data?.requests || []);
      setRecommendedPets(recRes.data?.data?.pets || []);
    } catch {
      /* keep last known data */
    }
  }, [isAdopter]);
  usePolling(refreshAdopterSilently, 30000, isAdopter);

  const fetchShelterDashboard = useCallback(async () => {
    if (!isShelter) return;
    setShelterLoading(true);
    setShelterError('');
    try {
      const [petsRes, reqRes, campRes, oppRes] = await Promise.all([
        api.get('/adoptions', { params: { postedByMe: 'true', status: 'all' } }),
        api.get('/adoptions/requests/received'),
        api.get('/campaigns', { params: { createdBy: user?._id, limit: 10 } }),
        api.get('/volunteers/opportunities', { params: { mine: 'true', limit: 6 } }),
      ]);
      setShelterPets(petsRes.data?.data?.pets || []);
      setReceivedRequests(reqRes.data?.data?.requests || []);
      setShelterCampaigns(campRes.data?.data?.campaigns || []);
      setShelterOpportunities(oppRes.data?.data?.opportunities || []);
    } catch (error) {
      setShelterError(getFriendlyErrorMessage(error));
    } finally {
      setShelterLoading(false);
    }
  }, [isShelter, user?._id]);

  const fetchVetDashboard = useCallback(async () => {
    if (!isVet) return;
    setVetLoading(true);
    setVetError('');
    try {
      const [clinicsRes, apptRes] = await Promise.all([
        api.get('/clinics/my'),
        api.get('/appointments/clinic'),
      ]);
      setVetClinics(clinicsRes.data?.data?.clinics || []);
      setVetAppointments(apptRes.data?.data?.appointments || []);
    } catch (error) {
      setVetError(getFriendlyErrorMessage(error));
    } finally {
      setVetLoading(false);
    }
  }, [isVet]);

  const fetchDonorDashboard = useCallback(async () => {
    if (!isDonor) return;
    setDonorLoading(true);
    setDonorError('');
    try {
      const [histRes, campRes] = await Promise.all([
        api.get('/donations/mine'),
        api.get('/campaigns', { params: { status: 'active', limit: 6 } }),
      ]);
      setMyDonations(histRes.data?.data?.donations || []);
      setDonorSummary(histRes.data?.data?.summary || {});
      setActiveCampaigns(campRes.data?.data?.campaigns || []);
    } catch (error) {
      setDonorError(getFriendlyErrorMessage(error));
    } finally {
      setDonorLoading(false);
    }
  }, [isDonor]);

  const fetchVolunteerDashboard = useCallback(async () => {
    if (!isVolunteer) return;
    setVolunteerLoading(true);
    setVolunteerError('');
    try {
      const [histRes, opsRes] = await Promise.all([
        api.get('/volunteers/history'),
        api.get('/volunteers/opportunities', { params: { status: 'open', limit: 6 } }),
      ]);
      setVolunteerHistory(histRes.data?.data || {});
      setOpenOpportunities(opsRes.data?.data?.opportunities || []);
    } catch (error) {
      setVolunteerError(getFriendlyErrorMessage(error));
    } finally {
      setVolunteerLoading(false);
    }
  }, [isVolunteer]);

  useEffect(() => {
    fetchOwnerDashboard();
    fetchRescuerDashboard();
    fetchAdopterDashboard();
    fetchShelterDashboard();
    fetchDonorDashboard();
    fetchVolunteerDashboard();
    fetchVetDashboard();
  }, [
    fetchOwnerDashboard,
    fetchRescuerDashboard,
    fetchAdopterDashboard,
    fetchShelterDashboard,
    fetchDonorDashboard,
    fetchVolunteerDashboard,
    fetchVetDashboard,
  ]);

  const handleQuickComplete = async (task) => {
    const prevTasks = ownerTasks;
    setOwnerTasks((curr) =>
      curr.map((t) => (t._id === task._id ? { ...t, status: 'completed' } : t))
    );
    try {
      const res = await api.patch(`/tasks/${task._id}/complete`);
      toast.success(res.data?.message || 'Task completed!');
      await fetchOwnerDashboard();
      refreshNotifications();
    } catch (error) {
      setOwnerTasks(prevTasks);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const handleClaimRescue = async (rescueId) => {
    setBusyCaseId(rescueId);
    try {
      await api.patch(`/rescues/${rescueId}/assign`);
      toast.success('Rescue case claimed!');
      await fetchRescuerDashboard();
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setBusyCaseId('');
    }
  };

  const handleAdvanceRescue = async (rescue) => {
    const idx = RESCUE_STATUS_STEPS.findIndex((s) => s.key === rescue.status);
    const next = RESCUE_STATUS_STEPS[idx + 1];
    if (!next) return;
    setBusyCaseId(rescue._id);
    try {
      await api.patch(`/rescues/${rescue._id}/status`, {
        status: next.key,
        note: `Advanced to ${next.label} from Rescuer Desk`,
      });
      toast.success(`Moved to ${next.label}!`);
      await fetchRescuerDashboard();
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setBusyCaseId('');
    }
  };

  const handleReviewAdoptionRequest = async (reqId, status) => {
    try {
      await api.patch(`/adoptions/requests/${reqId}/status`, { status });
      toast.success(`Request marked as ${status}.`);
      await fetchShelterDashboard();
      await fetchAdopterDashboard();
      await fetchOwnerDashboard();
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const handleUpdateVetAppointment = async (apptId, status) => {
    try {
      await api.patch(`/appointments/${apptId}/status`, { status });
      toast.success(`Appointment marked as ${status}.`);
      fetchVetDashboard();
      refreshNotifications();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const upcomingVaccinations = useMemo(() => {
    const items = [];
    ownerPets.forEach((pet) => {
      (pet.vaccinations || []).forEach((v) => {
        if (v.nextDueDate) {
          items.push({
            id: `${pet._id}-${v.name}-${v.nextDueDate}`,
            petId: pet._id,
            petName: pet.name,
            vaccineName: v.name,
            nextDueDate: v.nextDueDate,
            isOverdue: new Date(v.nextDueDate) < new Date(),
          });
        }
      });
    });
    return items.sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate));
  }, [ownerPets]);

  const myAssignedRescues = useMemo(
    () =>
      allRescues.filter(
        (r) =>
          (r.assignedRescuer?._id === user?._id || r.assignedRescuer === user?._id) &&
          r.status !== 'resolved'
      ),
    [allRescues, user?._id]
  );

  const openNearbyRescues = useMemo(
    () => allRescues.filter((r) => !r.assignedRescuer && r.status !== 'resolved'),
    [allRescues]
  );

  const computedStats = useMemo(() => {
    if (isAdopter && !adopterLoading) {
      const topScore = recommendedPets[0]?.compatibilityScore;
      const fosterCount = recommendedPets.filter((p) =>
        ['foster', 'both'].includes(p.listingType)
      ).length;
      return [
        { ...view.stats[0], value: recommendedPets.length, note: 'Available matches' },
        { ...view.stats[1], value: myRequests.length, note: 'Submitted applications' },
        { ...view.stats[2], value: fosterCount, note: 'Open to foster' },
        { ...view.stats[3], value: topScore ? `${topScore}%` : '—', note: 'Top compatibility fit' },
      ];
    }

    if (isShelter && !shelterLoading) {
      const availCount = shelterPets.filter((p) => p.status === 'available').length;
      const pendingReqs = receivedRequests.filter((r) => r.status === 'pending').length;
      const activeCamps = shelterCampaigns.filter((c) => c.status === 'active').length;
      const raisedTotal = shelterCampaigns.reduce((s, c) => s + (c.collectedAmount || 0), 0);
      return [
        { ...view.stats[0], value: availCount, note: `${shelterPets.length} total listings` },
        { ...view.stats[1], value: pendingReqs, note: 'Requests to review' },
        { ...view.stats[2], value: activeCamps, note: `${shelterCampaigns.length} total campaigns` },
        { ...view.stats[3], value: formatCurrency(raisedTotal), note: 'Raised across campaigns' },
      ];
    }

    if (isVet && !vetLoading) {
      const pendingVisits = vetAppointments.filter((a) => a.status === 'pending').length;
      const confirmedVisits = vetAppointments.filter((a) => a.status === 'confirmed').length;
      const verifiedClinics = vetClinics.filter((c) => c.isVerified).length;
      return [
        { ...view.stats[0], value: vetClinics.length, note: 'Registered clinics' },
        { ...view.stats[1], value: pendingVisits, note: 'Need confirmation' },
        { ...view.stats[2], value: confirmedVisits, note: 'Scheduled upcoming' },
        { ...view.stats[3], value: `${verifiedClinics}/${vetClinics.length}`, note: 'Admin verified' },
      ];
    }

    if (isRescuer && !rescuerLoading) {
      const openAll = allRescues.filter((r) => r.status !== 'resolved').length;
      const atVet = allRescues.filter((r) => r.status === 'at-vet-clinic').length;
      const resolved = allRescues.filter((r) => r.status === 'resolved').length;
      return [
        { ...view.stats[0], value: openAll, note: 'Active stray cases' },
        { ...view.stats[1], value: myAssignedRescues.length, note: 'Claimed by you' },
        { ...view.stats[2], value: atVet, note: 'Currently at clinics' },
        { ...view.stats[3], value: resolved, note: 'Safely resolved' },
      ];
    }

    if (isDonor && !donorLoading) {
      return [
        { ...view.stats[0], value: donorSummary.campaignsSupported || 0, note: 'Causes supported' },
        { ...view.stats[1], value: formatCurrency(donorSummary.totalContributed || 0), note: 'Simulated contributions' },
        { ...view.stats[2], value: donorSummary.donationCount || 0, note: `${donorSummary.monthlyCount || 0} monthly` },
        { ...view.stats[3], value: activeCampaigns.length, note: 'Open campaigns' },
      ];
    }

    if (isVolunteer && !volunteerLoading) {
      return [
        { ...view.stats[0], value: openOpportunities.length, note: 'Open shifts' },
        { ...view.stats[1], value: `${volunteerHistory.totalHours || 0}h`, note: 'Logged hours' },
        { ...view.stats[2], value: volunteerHistory.badges?.length || 0, note: 'Impact badges' },
        { ...view.stats[3], value: volunteerHistory.upcomingSignups?.length || 0, note: 'Upcoming shifts' },
      ];
    }

    if (!isOwner || !ownerStats) return view.stats;
    const lateTasks = ownerStats.overdue || 0;
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    return [
      { ...view.stats[0], value: ownerPets.length, note: 'Active pet profiles' },
      // Tasks still to do today (late ones included); the rest of the week as a note.
      {
        ...view.stats[1],
        label: 'Due Today',
        value: ownerStats.dueToday ?? 0,
        note:
          ownerStats.todayTotal > 0 && ownerStats.dueToday === 0
            ? 'All done for today!'
            : `${ownerStats.laterThisWeek ?? ownerStats.upcoming ?? 0} more this week`,
      },
      // Progress for today; on a day with no tasks, the last 7 days.
      ownerStats.todayPercent !== null && ownerStats.todayPercent !== undefined
        ? {
            ...view.stats[2],
            label: 'Done Today',
            value: `${ownerStats.todayPercent}%`,
            note: `${ownerStats.todayCompleted} of ${ownerStats.todayTotal} tasks`,
          }
        : {
            ...view.stats[2],
            label: 'Done This Week',
            value: `${ownerStats.weekPercent ?? 0}%`,
            note: `${ownerStats.weekCompleted || 0} of ${ownerStats.weekTotal || 0} tasks`,
          },
      // Only what is late today; missed daily routines from earlier days move to today.
      {
        ...view.stats[3],
        label: 'Overdue',
        value: lateTasks,
        note:
          lateTasks > 0
            ? `${plural(lateTasks, 'task')} late`
            : ownerStats.missedThisWeek > 0
            ? `${plural(ownerStats.missedThisWeek, 'routine')} missed this week`
            : 'All caught up!',
      },
    ];
  }, [
    isOwner, isRescuer, isAdopter, isShelter, isDonor, isVolunteer, isVet,
    ownerStats, ownerPets.length, allRescues, myAssignedRescues.length, rescuerLoading,
    recommendedPets, myRequests.length, adopterLoading,
    shelterPets, receivedRequests, shelterCampaigns, shelterLoading,
    vetClinics, vetAppointments, vetLoading,
    donorSummary, activeCampaigns.length, donorLoading,
    volunteerHistory, openOpportunities.length, volunteerLoading, view.stats,
  ]);

  const activeChecklistTasks = useMemo(
    () => ownerTasks.filter((t) => t.status !== 'completed').slice(0, 8),
    [ownerTasks]
  );

  if (isAdmin) {
    return <AdminDashboardPage />;
  }

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Greeting & Quick Actions Header */}
      <PageHeader
        image={IMAGES.PACK_BANNER}
        imagePos="50% 50%"
        banner
        badge={view.badge}
        title={`${getTimeGreeting()}, ${user?.name?.split(' ')[0] || 'Friend'}`}
        subtitle={view.subtitle}
        actions={
          <>
            {view.quickActions?.slice(0, 2).map((act) => (
              <Link key={act.to} to={act.to}>
                <Button size="sm" variant="outline" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  {act.label}
                </Button>
              </Link>
            ))}
            <Link to="/rescue/report">
              <Button size="sm" variant="warmth" leftIcon={<Siren className="h-4 w-4" />}>
                Report Stray
              </Button>
            </Link>
          </>
        }
      />

      {/* Top Bento KPI Row with Animated Sparklines */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {computedStats.map((stat) => {
          const parsed = parseNumericForStatCard(stat.value);
          return (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={parsed.value}
              prefix={parsed.prefix}
              suffix={parsed.suffix}
              icon={stat.icon}
              helperText={stat.note}
              tone={TONE_MAP[stat.tone] || 'brand'}
            />
          );
        })}
      </div>

      {/* Role-Specific Bento Workspaces */}
      {isOwner && (
        ownerLoading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <SkeletonCard className="lg:col-span-7" />
            <SkeletonCard className="lg:col-span-5" />
          </div>
        ) : ownerError ? (
          <ErrorState message={ownerError} onRetry={fetchOwnerDashboard} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Bento Span 7: Today's Tasks & Pet Profiles */}
            <div className="min-w-0 space-y-6 lg:col-span-7 flex flex-col">
              <Card className="flex-1">
                <CardHeader>
                  <div>
                    <h2 className="font-display text-xl font-bold text-ink-900">
                      Due &amp; Upcoming Care Checklist
                    </h2>
                    <p className="text-xs text-ink-500">
                      Check off tasks—recurring schedules automatically queue the next date.
                    </p>
                  </div>
                  <Link to="/care-planner">
                    <Button size="xs" variant="outline">Open Planner</Button>
                  </Link>
                </CardHeader>
                <CardBody className="space-y-2.5">
                  {activeChecklistTasks.length === 0 ? (
                    <EmptyState
                      illustration="tasks"
                      title="All routines caught up!"
                      description="No pending or overdue tasks on your list right now."
                      actionLabel="Schedule a Task"
                      onAction={() => navigate('/care-planner')}
                    />
                  ) : (
                    activeChecklistTasks.map((task) => {
                      const isOver = task.status === 'overdue';
                      return (
                        <div
                          key={task._id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/40 p-3.5 transition hover:border-brand-300"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleQuickComplete(task)}
                              aria-label={`Mark ${task.title} complete`}
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-brand-500 text-brand-600 transition hover:bg-brand-500 hover:text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-ink-900">
                                {task.title}
                              </p>
                              <p className="truncate text-xs text-ink-500">
                                {task.pet?.name || 'Pet'} · {formatDate(task.dueDate)} · {task.time || '09:00'}
                              </p>
                            </div>
                          </div>
                          <Badge variant={isOver ? 'danger' : 'accent'} size="sm" dot>
                            {isOver ? 'Overdue' : task.frequency || 'Once'}
                          </Badge>
                        </div>
                      );
                    })
                  )}
                </CardBody>
              </Card>

            </div>

            {/* Right Bento Span 5: Vaccines & Vet Appointments */}
            <div className="min-w-0 space-y-6 lg:col-span-5">
              <Card>
                <CardHeader>
                  <h2 className="font-display text-lg font-bold text-ink-900">
                    Upcoming Vaccines
                  </h2>
                  <Syringe className="h-5 w-5 text-brand-600 dark:text-brand-300" />
                </CardHeader>
                <CardBody className="space-y-2.5">
                  {upcomingVaccinations.length === 0 ? (
                    <p className="text-xs text-ink-500">
                      Add vaccine boosters on any pet profile to get reminders here.
                    </p>
                  ) : (
                    upcomingVaccinations.slice(0, 4).map((v) => (
                      <Link
                        key={v.id}
                        to={`/pets/${v.petId}`}
                        className="flex items-center justify-between rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5 transition hover:border-brand-300"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-ink-900">
                            {v.petName} · {v.vaccineName}
                          </p>
                          <p className="text-[11px] text-ink-500">
                            Due {formatDate(v.nextDueDate)}
                          </p>
                        </div>
                        <Badge variant={v.isOverdue ? 'danger' : 'accent'} size="sm">
                          {v.isOverdue ? 'Overdue' : 'Due'}
                        </Badge>
                      </Link>
                    ))
                  )}
                </CardBody>
              </Card>

              <Card>
                <CardHeader>
                  <h2 className="font-display text-lg font-bold text-ink-900">
                    Vet Appointments
                  </h2>
                  <Link to="/appointments">
                    <Button size="xs" variant="ghost">View All</Button>
                  </Link>
                </CardHeader>
                <CardBody className="space-y-2.5">
                  {ownerAppointments.length === 0 ? (
                    <p className="text-xs text-ink-500">
                      No upcoming clinic visits scheduled yet.{' '}
                      <Link to="/vets" className="font-bold text-brand-600 underline">
                        Book a clinic slot
                      </Link>
                    </p>
                  ) : (
                    ownerAppointments.slice(0, 4).map((appt) => (
                      <div
                        key={appt._id}
                        className="flex items-center justify-between rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-ink-900">
                            {appt.clinic?.name || 'Veterinary Clinic'}
                          </p>
                          <p className="text-[11px] text-ink-500">
                            {formatDate(appt.date)} at {appt.time}
                          </p>
                        </div>
                        <Badge
                          variant={
                            appt.status === 'confirmed'
                              ? 'success'
                              : appt.status === 'cancelled'
                              ? 'danger'
                              : 'accent'
                          }
                          size="sm"
                        >
                          {appt.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            </div>
            {/* Wellness full-width row */}
            <Card className="lg:col-span-12">
              <CardHeader>
                <h2 className="font-display text-xl font-bold text-ink-900">
                  Pet Wellness Overview
                </h2>
                <Link to="/pets">
                  <Button size="xs" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                    Manage Pets
                  </Button>
                </Link>
              </CardHeader>
              <CardBody>
                {ownerPets.length === 0 ? (
                  <EmptyState
                    illustration="pets"
                    title="Add your first companion"
                    description="Track vaccines, weight, allergies, and print a Digital Pet ID card."
                    actionLabel="Create Pet Profile"
                    onAction={() => navigate('/pets')}
                  />
                ) : (
                  <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                    {ownerPets.map((pet) => (
                      <Link
                        key={pet._id}
                        to={`/pets/${pet._id}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/40 p-3.5 transition hover:border-brand-300"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <SafeImage
                            src={resolveMediaUrl(pet.photo) || IMAGES.PLACEHOLDER}
                            alt={pet.name}
                            wrapperClassName="h-12 w-12 shrink-0 rounded-xl border border-line"
                            className="h-full w-full object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-display text-base font-bold text-ink-900">
                              {pet.name}
                            </p>
                            <p className="truncate text-xs capitalize text-ink-500">
                              {pet.species} · {pet.breed || 'Companion'}
                            </p>
                          </div>
                        </div>
                        <WellnessRing score={pet.wellnessScore || 75} size={56} strokeWidth={5} showLabel={false} />
                      </Link>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        )
      )}

      {isRescuer && (
        rescuerLoading ? (
          <div className="grid gap-6 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
        ) : rescuerError ? (
          <ErrorState message={rescuerError} onRetry={fetchRescuerDashboard} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">Cases I&apos;m Helping With</h2>
                <Link to="/rescue"><Button size="xs" variant="outline">Map View</Button></Link>
              </CardHeader>
              <CardBody className="space-y-3">
                {myAssignedRescues.length === 0 ? (
                  <EmptyState
                    illustration="rescues"
                    title="You haven't offered help on any case yet"
                    description="Open a case from the dispatch queue and offer help to see it here."
                  />
                ) : (
                  myAssignedRescues.map((rc) => {
                    const stepIdx = RESCUE_STATUS_STEPS.findIndex((s) => s.key === rc.status);
                    const nextStep = RESCUE_STATUS_STEPS[stepIdx + 1];
                    return (
                      <div key={rc._id} className="rounded-2xl border border-line bg-surface-2/40 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-base font-bold capitalize text-ink-900">
                              {rc.animalType} · {rc.condition?.replace(/-/g, ' ')}
                            </p>
                            <p className="text-xs text-ink-500">
                              <MapPin className="mr-1 inline h-3 w-3" />
                              {rc.location?.address || rc.location?.city}
                            </p>
                          </div>
                          <Badge variant="brand" size="sm">{rc.status.replace(/-/g, ' ')}</Badge>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <Link to={`/rescue/${rc._id}`} className="text-xs font-bold text-brand-600 hover:underline">
                            Open Timeline
                          </Link>
                          {nextStep && (
                            <Button
                              size="xs"
                              loading={busyCaseId === rc._id}
                              onClick={() => handleAdvanceRescue(rc)}
                            >
                              Move to {nextStep.label}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </CardBody>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">Open Unclaimed Reports</h2>
                <Badge variant="danger" dot>{openNearbyRescues.length} Open</Badge>
              </CardHeader>
              <CardBody className="space-y-3">
                {openNearbyRescues.slice(0, 5).map((rc) => (
                  <div key={rc._id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/40 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-bold capitalize text-ink-900">
                        {rc.animalType} ({rc.urgency}) · {rc.location?.city}
                      </p>
                      <p className="truncate text-xs text-ink-500">{rc.description}</p>
                    </div>
                    <Button
                      size="xs"
                      loading={busyCaseId === rc._id}
                      onClick={() => handleClaimRescue(rc._id)}
                    >
                      Claim Case
                    </Button>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>
        )
      )}

      {isOwner && !ownerLoading && !ownerError && (
        <div className="grid gap-6 lg:grid-cols-12">
          <ReceivedApplicationsPanel
            className="lg:col-span-12"
            requests={ownerReceivedRequests}
            onReview={handleReviewAdoptionRequest}
            onPost={() => setOwnerPostOpen(true)}
          />
          <ReportsAboutMyContentCard className="lg:col-span-12" onChanged={fetchOwnerDashboard} />
          <AdoptablePetFormModal
            isOpen={ownerPostOpen}
            onClose={() => setOwnerPostOpen(false)}
            onCreated={() => fetchOwnerDashboard()}
          />
        </div>
      )}

      {isAdopter && (
        adopterLoading ? (
          <div className="grid gap-6 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
        ) : adopterError ? (
          <ErrorState message={adopterError} onRetry={fetchAdopterDashboard} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <div>
                  <h2 className="font-display text-xl font-bold">Top Compatibility Matches</h2>
                  <p className="text-xs text-ink-500">Ranked against your living situation &amp; daily availability</p>
                </div>
                <Button size="xs" variant="outline" leftIcon={<Settings className="h-3.5 w-3.5" />} onClick={() => setPrefsModalOpen(true)}>
                  Preferences
                </Button>
              </CardHeader>
              <CardBody className="grid gap-3.5 sm:grid-cols-2">
                {!recommendedPets.some((p) => typeof p.compatibilityScore === 'number') && (
                  <div className="rounded-2xl border border-dashed border-line bg-surface-2/40 p-4 text-center sm:col-span-2">
                    <p className="text-xs text-ink-700">
                      Complete your adoption preferences to see your compatibility scores.
                    </p>
                    <Button size="xs" className="mt-2" onClick={() => setPrefsModalOpen(true)}>
                      Complete Your Preferences
                    </Button>
                  </div>
                )}
                {recommendedPets.slice(0, 4).map((pet) => (
                  <Link
                    key={pet._id}
                    to={`/adoption/${pet._id}`}
                    className="overflow-hidden rounded-2xl border border-line bg-surface-2/40 transition hover:border-brand-300"
                  >
                    <SafeImage
                      src={resolveMediaUrl(pet.photos?.[0]) || IMAGES.ADOPTION}
                      alt={pet.name}
                      wrapperClassName="aspect-[16/10] w-full"
                      className="h-full w-full object-cover"
                    />
                    <div className="p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-bold">{pet.name}</span>
                        {typeof pet.compatibilityScore === 'number' && (
                          <Badge variant="success" size="sm">{pet.compatibilityScore}% Match</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {pet.breed || pet.species} · {pet.city || 'Islamabad'}
                      </p>
                    </div>
                  </Link>
                ))}
              </CardBody>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">My Applications</h2>
                <Heart className="h-5 w-5 text-warmth-500" />
              </CardHeader>
              <CardBody className="space-y-2.5">
                {myRequests.length === 0 ? (
                  <EmptyState
                    illustration="adoptions"
                    title="No applications yet"
                    description="Browse adoptables and submit your adoption or foster request."
                    actionLabel="Browse Adoptables"
                    onAction={() => navigate('/adoption')}
                  />
                ) : (
                  myRequests.map((req) => (
                    <div key={req._id} className="flex items-center justify-between rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5">
                      <div>
                        <p className="text-xs font-extrabold text-ink-900">
                          {req.pet?.name || 'Pet'} ({req.type})
                        </p>
                        <p className="text-[11px] text-ink-500">{formatDate(req.createdAt)}</p>
                        {req.reviewerNote && req.status !== 'pending' && (
                          <p className="text-[11px] text-ink-700">{req.reviewerNote}</p>
                        )}
                      </div>
                      <Badge variant={req.status === 'approved' ? 'success' : req.status === 'rejected' ? 'danger' : req.status === 'withdrawn' ? 'default' : 'accent'} size="sm" className="capitalize">
                        {req.status}
                      </Badge>
                    </div>
                  ))
                )}
                <MyAppointmentsSection />
              </CardBody>
            </Card>

            <MyReportsCard className="lg:col-span-12" />

            <AdoptionPreferencesModal
              isOpen={prefsModalOpen}
              onClose={() => setPrefsModalOpen(false)}
              onSaved={() => fetchAdopterDashboard()}
            />
          </div>
        )
      )}

      {isShelter && (
        shelterLoading ? (
          <div className="grid gap-6 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
        ) : shelterError ? (
          <ErrorState message={shelterError} onRetry={fetchShelterDashboard} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <ReceivedApplicationsPanel
              className="lg:col-span-7"
              requests={receivedRequests}
              onReview={handleReviewAdoptionRequest}
              onPost={() => setPostAdoptOpen(true)}
            />

            <Card className="lg:col-span-5">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">Shelter Campaigns</h2>
                <Link to="/donate"><Button size="xs" variant="ghost">Manage</Button></Link>
              </CardHeader>
              <CardBody className="space-y-3">
                {shelterCampaigns.slice(0, 4).map((camp) => (
                  <Link key={camp._id} to={`/donate/${camp._id}`} className="block rounded-xl border border-line bg-surface-2/40 p-3.5 transition hover:border-brand-300">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-ink-900">{camp.title}</span>
                      <Badge variant={camp.status === 'completed' ? 'success' : 'brand'} size="sm">
                        {camp.status}
                      </Badge>
                    </div>
                    <ProgressBar value={camp.collectedAmount} max={camp.targetAmount} size="sm" className="mt-2.5" />
                  </Link>
                ))}
              </CardBody>
            </Card>

            {/* FR-DASH-08: the shelter's own volunteer opportunities */}
            <Card className="lg:col-span-12">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">My Volunteer Opportunities</h2>
                <Link to="/volunteer"><Button size="xs" variant="outline">Manage</Button></Link>
              </CardHeader>
              <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shelterOpportunities.length === 0 ? (
                  <p className="text-xs text-ink-500 sm:col-span-2 lg:col-span-3">
                    You haven&apos;t posted any volunteer opportunities yet.
                  </p>
                ) : (
                  shelterOpportunities.map((opp) => (
                    <Link
                      key={opp._id}
                      to="/volunteer"
                      className="block rounded-xl border border-line bg-surface-2/40 p-3.5 transition hover:border-brand-300"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-ink-900">{opp.title}</span>
                        <Badge variant={opp.status === 'open' ? 'success' : 'subtle'} size="sm" className="capitalize">
                          {opp.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-500">
                        {formatDate(opp.date)} · {opp.location?.city || '—'}
                      </p>
                      <p className="mt-1 text-xs font-bold text-ink-700">
                        {(opp.volunteers || []).length} / {opp.requiredVolunteers || 0} volunteers signed up
                      </p>
                    </Link>
                  ))
                )}
              </CardBody>
            </Card>

            <ReportsAboutMyContentCard className="lg:col-span-12" onChanged={fetchShelterDashboard} />

            <AdoptablePetFormModal
              isOpen={postAdoptOpen}
              onClose={() => setPostAdoptOpen(false)}
              onCreated={() => fetchShelterDashboard()}
            />
          </div>
        )
      )}

      {isVet && (
        vetLoading ? (
          <div className="grid gap-6 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
        ) : vetError ? (
          <ErrorState message={vetError} onRetry={fetchVetDashboard} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">Appointment Queue</h2>
                <Link to="/vet-console"><Button size="xs" variant="outline">Full Console</Button></Link>
              </CardHeader>
              <CardBody className="space-y-3">
                {vetAppointments.length === 0 ? (
                  <EmptyState illustration="tasks" title="No appointments yet" description="Patient booking requests will appear here." />
                ) : (
                  vetAppointments.slice(0, 6).map((appt) => (
                    <div key={appt._id} className="rounded-2xl border border-line bg-surface-2/40 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-ink-900">
                            {appt.user?.name || 'Pet Parent'} · {appt.pet?.name || 'Pet'}
                          </p>
                          <p className="text-xs text-ink-500">
                            <Clock className="mr-1 inline h-3 w-3" />
                            {formatDate(appt.date)} at {appt.time} · {appt.doctor}
                          </p>
                          <p className="mt-1 text-xs text-ink-700">{appt.reason}</p>
                        </div>
                        <Badge variant={appt.status === 'confirmed' ? 'success' : appt.status === 'completed' ? 'brand' : 'accent'} size="sm">
                          {appt.status}
                        </Badge>
                      </div>
                      {appt.status === 'pending' && (
                        <div className="mt-3 flex gap-2">
                          <Button size="xs" leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />} onClick={() => handleUpdateVetAppointment(appt._id, 'confirmed')}>
                            Confirm
                          </Button>
                          <Button size="xs" variant="outline" leftIcon={<X className="h-3.5 w-3.5" />} onClick={() => handleUpdateVetAppointment(appt._id, 'cancelled')}>
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardBody>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">My Clinics</h2>
                <Stethoscope className="h-5 w-5 text-brand-600" />
              </CardHeader>
              <CardBody className="space-y-3">
                {vetClinics.map((c) => (
                  <Link key={c._id} to={`/vets/${c._id}`} className="flex items-center justify-between rounded-xl border border-line bg-surface-2/40 p-3.5">
                    <div>
                      <p className="text-sm font-bold text-ink-900">{c.name}</p>
                      <p className="text-xs text-ink-500">{c.area}, {c.city}</p>
                    </div>
                    <Badge variant={c.isVerified ? 'success' : 'accent'} size="sm">
                      {c.isVerified ? 'Verified' : 'Pending'}
                    </Badge>
                  </Link>
                ))}
              </CardBody>
            </Card>
          </div>
        )
      )}

      {isDonor && (
        donorLoading ? (
          <div className="grid gap-6 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
        ) : donorError ? (
          <ErrorState message={donorError} onRetry={fetchDonorDashboard} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">Active Urgent Campaigns</h2>
                <Link to="/donate"><Button size="xs" variant="outline">View All</Button></Link>
              </CardHeader>
              <CardBody className="space-y-3">
                {activeCampaigns.slice(0, 4).map((camp) => (
                  <Link key={camp._id} to={`/donate/${camp._id}`} className="block rounded-2xl border border-line bg-surface-2/40 p-4 transition hover:border-brand-300">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-ink-900">{camp.title}</span>
                      <Badge variant="brand" size="sm">{camp.category}</Badge>
                    </div>
                    <ProgressBar
                      value={camp.collectedAmount}
                      max={camp.targetAmount}
                      label={`${formatCurrency(camp.collectedAmount)} of ${formatCurrency(camp.targetAmount)}`}
                      className="mt-3"
                    />
                  </Link>
                ))}
              </CardBody>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">Recent Receipts</h2>
                <Link to="/donations/history"><Button size="xs" variant="ghost">History</Button></Link>
              </CardHeader>
              <CardBody className="space-y-2.5">
                {myDonations.length === 0 ? (
                  <EmptyState illustration="campaigns" title="No donations yet" description="Support your first medical rescue or supplies drive." actionLabel="Explore Campaigns" onAction={() => navigate('/donate')} />
                ) : (
                  myDonations.slice(0, 5).map((d) => (
                    <div key={d._id} className="flex items-center justify-between rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5">
                      <div>
                        <p className="text-xs font-extrabold text-ink-900">{d.campaign?.title || 'Campaign'}</p>
                        <p className="text-[11px] text-ink-500">{d.receiptNumber} · {formatDate(d.createdAt)}</p>
                      </div>
                      <Badge variant="success" size="sm">{formatCurrency(d.amount)}</Badge>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>
        )
      )}

      {isVolunteer && (
        volunteerLoading ? (
          <div className="grid gap-6 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
        ) : volunteerError ? (
          <ErrorState message={volunteerError} onRetry={fetchVolunteerDashboard} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">Open Volunteer Opportunities</h2>
                <Link to="/volunteer"><Button size="xs" variant="outline">All Shifts</Button></Link>
              </CardHeader>
              <CardBody className="space-y-3">
                {openOpportunities.slice(0, 4).map((opp) => (
                  <Link key={opp._id} to="/volunteer" className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/40 p-3.5 transition hover:border-brand-300">
                    <div>
                      <p className="text-sm font-bold text-ink-900">{opp.title}</p>
                      <p className="text-xs text-ink-500">{formatDate(opp.date)} · {opp.location?.city}</p>
                    </div>
                    <Badge variant="accent" size="sm">{opp.type.replace(/-/g, ' ')}</Badge>
                  </Link>
                ))}
              </CardBody>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">My Impact Badges</h2>
                <Award className="h-5 w-5 text-accent-600" />
              </CardHeader>
              <CardBody>
                <div className="flex flex-wrap gap-2">
                  {(volunteerHistory.badges || []).length === 0 ? (
                    <p className="text-xs text-ink-500">Sign up &amp; complete shifts to unlock community badges.</p>
                  ) : (
                    volunteerHistory.badges.map((b) => {
                      const label = typeof b === 'string' ? b : b.title || b.name;
                      return (
                        <Badge key={label} variant="brand" dot>{label}</Badge>
                      );
                    })
                  )}
                </div>
              </CardBody>
            </Card>

            {/* FR-DASH-06: contribution history */}
            <Card className="lg:col-span-12">
              <CardHeader>
                <h2 className="font-display text-xl font-bold">My Contribution History</h2>
                <Badge variant="brand" size="sm">
                  {volunteerHistory.totalHours || 0}h total
                </Badge>
              </CardHeader>
              <CardBody className="space-y-2.5">
                {(volunteerHistory.contributionHistory || []).length === 0 ? (
                  <p className="text-xs text-ink-500">
                    No completed contributions yet. Finished shifts will be listed here.
                  </p>
                ) : (
                  [...volunteerHistory.contributionHistory]
                    .sort((a, b) => new Date(b.date) - new Date(a.date))
                    .slice(0, 6)
                    .map((item) => (
                      <div
                        key={item._id || `${item.title}-${item.date}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-bold text-ink-900">
                            {item.title || item.opportunity?.title || 'Volunteer shift'}
                          </p>
                          <p className="text-xs capitalize text-ink-500">
                            {(item.type || item.opportunity?.type || 'volunteering').replace(/-/g, ' ')} · {formatDate(item.date)}
                          </p>
                        </div>
                        <Badge variant="success" size="sm">{item.hours || 0}h</Badge>
                      </div>
                    ))
                )}
              </CardBody>
            </Card>
          </div>
        )
      )}

      {/* Universal Bento Footer Quick Bar */}
      {/* Quick bar hidden for pet owners */}
      {!isOwner && (
      <Card variant="subtle" padding="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/60 dark:text-brand-200">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink-900">Need quick navigation?</p>
              <p className="text-xs text-ink-500">
                Press <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-bold">Ctrl</kbd> + <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-bold">K</kbd> anytime to jump to any page or toggle dark mode.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/lost-found"><Button size="xs" variant="outline">Lost &amp; Found</Button></Link>
            <Link to="/donate"><Button size="xs" variant="outline" leftIcon={<HeartHandshake className="h-3.5 w-3.5" />}>Donate</Button></Link>
            <Link to="/volunteer"><Button size="xs" variant="outline" leftIcon={<Users className="h-3.5 w-3.5" />}>Volunteer</Button></Link>
            <Link to="/care-planner"><Button size="xs" variant="outline" leftIcon={<CalendarHeart className="h-3.5 w-3.5" />}>Planner</Button></Link>
          </div>
        </div>
      </Card>
      )}
    </PageTransition>
  );
};

export default DashboardHomePage;
