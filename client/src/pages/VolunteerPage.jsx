import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  Lock,
  MapPin,
  Megaphone,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  Input,
  ProgressBar,
  Select,
  SkeletonCard,
  Tabs,
} from '../components/ui';
import VolunteerOpportunityModal, {
  ACTIVITY_TYPE_OPTIONS,
} from '../components/volunteer/VolunteerOpportunityModal';
import { formatDate } from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/validators';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// A shift dated today still counts as upcoming.
const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));
const endOfToday = () => new Date(new Date().setHours(23, 59, 59, 999));
const isPastShift = (op) => Boolean(op?.date && new Date(op.date) < startOfToday());

const BADGE_ICONS = {
  sparkles: Sparkles,
  shield: ShieldCheck,
  heart: Heart,
  truck: Truck,
  megaphone: Megaphone,
  award: Award,
};

const CITY_OPTIONS = [
  { value: 'all', label: 'All Cities' },
  { value: 'Islamabad', label: 'Islamabad' },
  { value: 'Rawalpindi', label: 'Rawalpindi' },
  { value: 'Lahore', label: 'Lahore' },
  { value: 'Karachi', label: 'Karachi' },
];

const URGENCY_BADGE = {
  high: { label: 'High Priority', variant: 'danger' },
  medium: { label: 'Medium', variant: 'accent' },
  low: { label: 'Flexible', variant: 'success' },
};

const VolunteerPage = () => {
  const { user, isAuthenticated } = useAuth();
  const canPostOpportunity = ['shelter', 'rescuer', 'vet', 'admin'].includes(
    user?.role
  );

  const [activeTab, setActiveTab] = useState('opportunities');
  const [opportunities, setOpportunities] = useState([]);
  const [openCount, setOpenCount] = useState(0);
  const [loadingOps, setLoadingOps] = useState(true);
  const [opsError, setOpsError] = useState('');

  const [typeFilter, setTypeFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  // Past shifts are hidden unless asked for (they can't be joined any more).
  const [showPast, setShowPast] = useState(false);
  // Organizer's own shifts are loaded on their own, so past shifts that still
  // need attendance marked don't disappear with the "upcoming only" filter.
  const [managedOps, setManagedOps] = useState([]);
  // Attendance form: which shift is open, who attended, and the hours.
  const [attendanceFor, setAttendanceFor] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [attendanceHours, setAttendanceHours] = useState('');

  const [actionId, setActionId] = useState(null);
  const [postModalOpen, setPostModalOpen] = useState(false);

  // Profile, Badges & History State
  const [profileLoading, setProfileLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [badgeCatalog, setBadgeCatalog] = useState([]);
  const [earnedBadges, setEarnedBadges] = useState([]);
  const [totalHours, setTotalHours] = useState(0);
  const [historyItems, setHistoryItems] = useState([]);
  const [upcomingSignups, setUpcomingSignups] = useState([]);

  const [availability, setAvailability] = useState([]);
  const [profileCity, setProfileCity] = useState(user?.city || 'Islamabad');
  const [profileArea, setProfileArea] = useState(user?.area || '');
  const [skillsText, setSkillsText] = useState('');
  const [preferredActivities, setPreferredActivities] = useState([]);

  const fetchOpportunities = useCallback(async () => {
    setLoadingOps(true);
    setOpsError('');
    try {
      const { data } = await api.get('/volunteers/opportunities', {
        params: {
          type: typeFilter,
          city: cityFilter,
          status: statusFilter,
          search: search.trim() || undefined,
          dateFrom: showPast ? undefined : startOfToday().toISOString(),
          limit: 30,
        },
      });
      setOpportunities(data.data.opportunities || []);
      setOpenCount(data.data.summary?.openCount || 0);
    } catch (err) {
      setOpsError(getFriendlyErrorMessage(err));
    } finally {
      setLoadingOps(false);
    }
  }, [typeFilter, cityFilter, statusFilter, search, showPast]);

  const fetchManagedOps = useCallback(async () => {
    if (!isAuthenticated || !canPostOpportunity) return;
    try {
      const { data } = await api.get('/volunteers/opportunities', {
        params: { ...(user?.role === 'admin' ? {} : { mine: 'true' }), limit: 50 },
      });
      setManagedOps(data.data.opportunities || []);
    } catch {
      // the organizer tab just stays as it was
    }
  }, [isAuthenticated, canPostOpportunity, user?.role]);

  useEffect(() => {
    fetchManagedOps();
  }, [fetchManagedOps]);

  const fetchPersonalVolunteerData = useCallback(async () => {
    if (!isAuthenticated) return;
    setProfileLoading(true);
    try {
      const [profRes, histRes] = await Promise.all([
        api.get('/volunteers/profile/me'),
        api.get('/volunteers/history'),
      ]);
      const prof = profRes.data?.data?.profile || {};
      const catalog = profRes.data?.data?.badgeCatalog || [];

      setBadgeCatalog(catalog);
      setAvailability(prof.availability || []);
      setProfileCity(prof.location?.city || user?.city || 'Islamabad');
      setProfileArea(prof.location?.area || user?.area || '');
      setSkillsText((prof.skills || []).join(', '));
      setPreferredActivities(prof.preferredActivities || []);

      const histData = histRes.data?.data || {};
      setEarnedBadges(histData.badges || []);
      setTotalHours(histData.totalHours || 0);
      setHistoryItems(histData.contributionHistory || []);
      setUpcomingSignups(histData.upcomingSignups || []);
    } catch {
      // Keep UI usable if profile hasn't been created yet
    } finally {
      setProfileLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOpportunities();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchOpportunities]);

  useEffect(() => {
    fetchPersonalVolunteerData();
  }, [fetchPersonalVolunteerData]);

  const handleSignup = async (opId) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to sign up for volunteer tasks.');
      return;
    }
    setActionId(opId);
    try {
      const { data } = await api.post(
        `/volunteers/opportunities/${opId}/signup`
      );
      toast.success(data.message || 'Signed up to volunteer!');
      await Promise.all([fetchOpportunities(), fetchPersonalVolunteerData(), fetchManagedOps()]);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  const handleWithdraw = async (opId) => {
    setActionId(opId);
    try {
      const { data } = await api.post(
        `/volunteers/opportunities/${opId}/withdraw`
      );
      toast.success(data.message || 'Withdrawn from opportunity');
      await Promise.all([fetchOpportunities(), fetchPersonalVolunteerData(), fetchManagedOps()]);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  const openAttendance = (op) => {
    const done = new Set((op.completedVolunteers || []).map((v) => String(v._id || v)));
    setAttendanceFor(op._id);
    setAttendees(
      (op.volunteers || []).map((v) => String(v._id || v)).filter((vid) => !done.has(vid))
    );
    setAttendanceHours(String(op.estimatedHours || 2));
  };

  // Only the volunteers ticked as "attended" get hours and badges.
  const handleMarkCompleted = async (opId) => {
    const hours = Number(attendanceHours);
    if (!Number.isFinite(hours) || hours < 0.5 || hours > 24) {
      toast.error('Hours must be between 0.5 and 24.');
      return;
    }
    setActionId(opId);
    try {
      const { data } = await api.patch(
        `/volunteers/opportunities/${opId}/complete`,
        { markOpportunityCompleted: true, volunteerIds: attendees, hours }
      );
      setAttendanceFor(null);
      toast.success(data.message || 'Shift marked completed!');
      await Promise.all([fetchOpportunities(), fetchPersonalVolunteerData(), fetchManagedOps()]);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  const toggleAvailabilityDay = (day) => {
    setAvailability((prev) => {
      const exists = prev.some((slot) => slot.day === day);
      if (exists) {
        return prev.filter((slot) => slot.day !== day);
      }
      return [...prev, { day, from: '09:00', to: '17:00' }];
    });
  };

  const updateSlotTime = (day, field, value) => {
    setAvailability((prev) =>
      prev.map((slot) => (slot.day === day ? { ...slot, [field]: value } : slot))
    );
  };

  const togglePreferredActivity = (activity) => {
    setPreferredActivities((prev) =>
      prev.includes(activity)
        ? prev.filter((a) => a !== activity)
        : [...prev, activity]
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.put('/volunteers/profile/me', {
        availability,
        location: { city: profileCity, area: profileArea },
        skills,
        preferredActivities,
      });
      toast.success('Volunteer profile & weekly availability saved!');
      fetchPersonalVolunteerData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const myManagedOps = managedOps;

  const tabs = [
    { id: 'opportunities', label: `Open Opportunities (${openCount})` },
    ...(isAuthenticated
      ? [
          {
            id: 'badges',
            label: `Badges & History (${earnedBadges.length})`,
          },
          { id: 'profile', label: 'My Availability & Skills' },
        ]
      : []),
    ...(canPostOpportunity
      ? [{ id: 'manage', label: `Organizer Shifts (${myManagedOps.length})` }]
      : []),
  ];

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Hero Banner */}
      <section className="overflow-hidden relative rounded-3xl border border-ink-700/12 bg-gradient-to-br from-success-50 via-ivory to-surface-2/85 p-6 sm:p-8 shadow-soft-sm">
        {/* photo */}
        <img
          src={IMAGES.SHELTER_VOLUNTEER}
          alt=""
          aria-hidden="true"
          draggable="false"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] object-cover md:block"
          style={{ objectPosition: '50% 40%', maskImage: 'linear-gradient(90deg, transparent 0%, #000 55%)', WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 55%)' }}
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">
                <Users className="mr-1 h-3.5 w-3.5" />
                Volunteer & Community Support
              </Badge>
              <Badge variant="accent">{openCount} Open Shifts</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold text-ink-900 sm:text-4xl">
              Lend a Helping Hand to Rescued & Shelter Pets
            </h1>
            <p className="text-sm text-ink-700 sm:text-base">
              Join clinic transport relays, stray feeding routes, short-term
              fostering, or adoption showcases. Log verified hours and unlock
              community impact badges.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {canPostOpportunity && (
                <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setPostModalOpen(true)}>
                  Post Volunteer Opportunity
                </Button>
              )}
              {!isAuthenticated && (
                <Link to="/login">
                  <Button variant="outline">
                    Sign In to Track Hours & Earn Badges
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {isAuthenticated && (
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="rounded-2xl border border-ink-700/12 bg-surface/90 p-4 text-center backdrop-blur-sm">
                <p className="font-display text-2xl font-bold text-brand-500">
                  {totalHours}
                </p>
                <p className="text-[11px] font-bold text-ink-700">Hours Logged</p>
              </div>
              <div className="rounded-2xl border border-ink-700/12 bg-surface/90 p-4 text-center backdrop-blur-sm">
                <p className="font-display text-2xl font-bold text-brand-700">
                  {earnedBadges.length}
                </p>
                <p className="text-[11px] font-bold text-ink-700">Badges</p>
              </div>
              <div className="rounded-2xl border border-ink-700/12 bg-surface/90 p-4 text-center backdrop-blur-sm">
                <p className="font-display text-2xl font-bold text-ink-900">
                  {upcomingSignups.length}
                </p>
                <p className="text-[11px] font-bold text-ink-700">Active Signups</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: Open Opportunities */}
      {activeTab === 'opportunities' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search task, area, title..."
                className="w-full rounded-xl border border-ink-700/15 bg-white py-2.5 pl-10 pr-3 text-xs font-semibold text-ink-900 placeholder:text-ink-700/60 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <Select
              options={[
                { value: 'all', label: 'All Activity Types' },
                ...ACTIVITY_TYPE_OPTIONS,
              ]}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            />

            <Select
              options={CITY_OPTIONS}
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
            />

            <Select
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'open', label: 'Open Spots' },
                { value: 'filled', label: 'Filled' },
                { value: 'completed', label: 'Completed' },
              ]}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            />
          </div>
          <label className="-mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-700">
            <input
              type="checkbox"
              checked={showPast}
              onChange={(e) => setShowPast(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-brand-500"
            />
            Show past shifts too
          </label>

          {loadingOps ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : opsError ? (
            <ErrorState message={opsError} onRetry={fetchOpportunities} />
          ) : opportunities.length === 0 ? (
            <EmptyState
              title={
                showPast
                  ? 'No volunteer opportunities match these filters'
                  : 'No upcoming shifts match these filters'
              }
              description={
                showPast
                  ? 'Try switching city or activity type filters to see more ways you can help.'
                  : 'Past shifts are hidden. Tick "Show past shifts too" to see them, or try other filters.'
              }
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setTypeFilter('all');
                    setCityFilter('all');
                    setStatusFilter('all');
                    setSearch('');
                    setShowPast(false);
                  }}
                >
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {opportunities.map((op) => {
                const signedCount = op.volunteers?.length || 0;
                const spotsLeft = Math.max(
                  0,
                  (op.requiredVolunteers || 1) - signedCount
                );
                const isJoined = Boolean(
                  user?._id &&
                    op.volunteers?.some(
                      (v) => (v._id || v).toString() === user._id.toString()
                    )
                );
                const isCompletedForUser = Boolean(
                  user?._id &&
                    op.completedVolunteers?.some(
                      (v) => (v._id || v).toString() === user._id.toString()
                    )
                );
                const urg = URGENCY_BADGE[op.urgency] || URGENCY_BADGE.medium;
                const past = isPastShift(op);

                return (
                  <Card
                    key={op._id}
                    className="flex h-full flex-col justify-between text-ink-700/12"
                  >
                    <CardBody className="flex flex-1 flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant={urg.variant}>{urg.label}</Badge>
                          <Badge variant="subtle" className="capitalize">
                            {op.type?.replace(/-/g, ' ')}
                          </Badge>
                        </div>

                        <h3 className="font-display text-lg font-bold text-ink-900">
                          {op.title}
                        </h3>

                        <p className="text-xs leading-relaxed text-ink-700">
                          {op.description}
                        </p>

                        <div className="space-y-1.5 rounded-2xl bg-surface-2/50 p-3 text-xs text-ink-700">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500" />
                            <span>
                              {op.location?.city}
                              {op.location?.area
                                ? ` • ${op.location.area}`
                                : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-brand-700" />
                            <span>{formatDate(op.date)}</span>
                            <span>•</span>
                            <Clock className="h-3.5 w-3.5 shrink-0 text-accent-600" />
                            <span>~{op.estimatedHours || 2} hrs</span>
                          </div>
                          {op.postedBy?.name && (
                            <p className="text-[11px] font-bold text-ink-900">
                              Posted by {op.postedBy.name}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3 pt-1">
                        <ProgressBar
                          value={signedCount}
                          max={op.requiredVolunteers}
                          label={`${signedCount} of ${op.requiredVolunteers} volunteers joined`}
                          variant={spotsLeft === 0 ? 'success' : 'brand'}
                          size="sm"
                        />

                        {isCompletedForUser ? (
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-success-50 py-2 text-xs font-extrabold text-brand-800">
                            <CheckCircle2 className="h-4 w-4" />
                            Shift Completed & Hours Logged
                          </div>
                        ) : isJoined ? (
                          <Button
                            leftIcon={<UserMinus className="h-4 w-4" />}
                            variant="outline"
                            className="w-full border-danger/35 text-danger hover:bg-danger/10"
                            loading={actionId === op._id}
                            disabled={op.status === 'completed' || past}
                            onClick={() => handleWithdraw(op._id)}
                          >
                            Withdraw Signup
                          </Button>
                        ) : (
                          <Button
                            leftIcon={<UserCheck className="h-4 w-4" />}
                            className="w-full"
                            disabled={past || op.status !== 'open' || spotsLeft === 0}
                            loading={actionId === op._id}
                            onClick={() => handleSignup(op._id)}
                          >
                            {op.status === 'completed'
                              ? 'Shift Completed'
                              : past
                              ? 'Shift date has passed'
                              : spotsLeft === 0 || op.status === 'filled'
                              ? 'Spots Filled'
                              : `Sign Up (${spotsLeft} left)`}
                          </Button>
                        )}
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Badges & Contribution History */}
      {activeTab === 'badges' && isAuthenticated && (
        <div className="space-y-8">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink-900">
                  Volunteer Badge Showcase
                </h2>
                <p className="text-xs text-ink-700">
                  Badges automatically unlock as organizers verify completed
                  shifts.
                </p>
              </div>
              <Badge variant="success">
                {earnedBadges.length} / {badgeCatalog.length} Unlocked
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {badgeCatalog.map((badge) => {
                const unlocked = earnedBadges.includes(badge.name);
                const Icon = BADGE_ICONS[badge.iconKey] || Award;
                return (
                  <Card
                    key={badge.name}
                    className={`border transition-all ${
                      unlocked
                        ? 'text-accent-500/55 bg-gradient-to-br from-accent-50/80 to-white shadow-soft-xs'
                        : 'text-ink-700/10 bg-surface-2/30 opacity-75'
                    }`}
                  >
                    <CardBody className="flex items-start gap-3.5">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                          unlocked
                            ? 'bg-accent-500 text-ink-900 shadow-xs'
                            : 'bg-surface-2 text-ink-700/60'
                        }`}
                      >
                        {unlocked ? (
                          <Icon className="h-6 w-6" />
                        ) : (
                          <Lock className="h-5 w-5" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-extrabold text-ink-900">
                            {badge.name}
                          </h3>
                          {unlocked && <Badge variant="success">Unlocked</Badge>}
                        </div>
                        <p className="text-xs text-ink-700">{badge.description}</p>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Upcoming Signups */}
            <Card className="lg:col-span-5 text-ink-700/12">
              <CardBody className="space-y-4">
                <h3 className="font-display text-lg font-bold text-ink-900">
                  Upcoming Signed-Up Shifts
                </h3>
                {upcomingSignups.length === 0 ? (
                  <p className="rounded-2xl bg-surface-2/40 p-4 text-xs text-ink-700">
                    You have no upcoming volunteer shifts yet. Browse Open
                    Opportunities to join one!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {upcomingSignups.map((item) => (
                      <div
                        key={item._id}
                        className="rounded-2xl border border-ink-700/10 bg-ivory/70 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-extrabold text-ink-900">
                            {item.title}
                          </p>
                          <Badge variant="subtle" className="capitalize shrink-0">
                            {item.type?.replace(/-/g, ' ')}
                          </Badge>
                        </div>
                        <p className="text-xs text-ink-700">
                          {formatDate(item.date)} • {item.location?.city}
                        </p>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-danger px-0"
                          loading={actionId === item._id}
                          onClick={() => handleWithdraw(item._id)}
                        >
                          Withdraw
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>

            {/* Contribution History Timeline */}
            <Card className="lg:col-span-7 text-ink-700/12">
              <CardBody className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-ink-900">
                    Verified Contribution Timeline
                  </h3>
                  <span className="text-xs font-extrabold text-brand-500">
                    Total: {totalHours} hrs
                  </span>
                </div>

                {profileLoading ? (
                  <SkeletonCard />
                ) : historyItems.length === 0 ? (
                  <p className="rounded-2xl bg-surface-2/40 p-4 text-xs text-ink-700">
                    Completed shifts will appear here once an organizer marks
                    your participation complete.
                  </p>
                ) : (
                  <div className="space-y-3 border-l-2 border-success/40 pl-4">
                    {historyItems.map((entry, idx) => (
                      <div
                        key={entry._id || idx}
                        className="relative rounded-2xl border border-ink-700/10 bg-white p-3.5"
                      >
                        <span className="absolute -left-[23px] top-4 h-3 w-3 rounded-full border-2 border-surface bg-success" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-extrabold text-ink-900">
                            {entry.title}
                          </p>
                          <Badge variant="success">+{entry.hours} hrs</Badge>
                        </div>
                        <p className="mt-1 text-xs text-ink-700">
                          {formatDate(entry.date)} •{' '}
                          <span className="capitalize">
                            {entry.type?.replace(/-/g, ' ')}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: Volunteer Profile & Weekly Availability Grid */}
      {activeTab === 'profile' && isAuthenticated && (
        <Card className="text-ink-700/12">
          <CardBody>
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink-900">
                  Volunteer Profile & Weekly Availability
                </h2>
                <p className="text-xs text-ink-700">
                  Let shelters and rescuers know which days and activities fit
                  your schedule best.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Preferred City"
                  value={profileCity}
                  onChange={(e) => setProfileCity(e.target.value)}
                />
                <Input
                  label="Sector / Area"
                  value={profileArea}
                  onChange={(e) => setProfileArea(e.target.value)}
                  placeholder="e.g., Chaklala / F-10"
                />
                <Input
                  label="Skills (comma separated)"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="Pet Transport, Photography, Foster Care"
                />
              </div>

              {/* Weekly Availability Grid */}
              <div className="space-y-3">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Weekly Availability Grid
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {DAYS.map((day) => {
                    const slot = availability.find((s) => s.day === day);
                    const active = Boolean(slot);
                    return (
                      <div
                        key={day}
                        className={`rounded-2xl border p-3.5 transition-all ${
                          active
                            ? 'border-success bg-success-50/75'
                            : 'text-ink-700/12 bg-white'
                        }`}
                      >
                        <label className="flex cursor-pointer items-center justify-between">
                          <span className="text-sm font-extrabold text-ink-900">
                            {day}
                          </span>
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleAvailabilityDay(day)}
                            className="h-4 w-4 accent-sage"
                          />
                        </label>
                        {active ? (
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <input
                              type="time"
                              value={slot.from}
                              onChange={(e) =>
                                updateSlotTime(day, 'from', e.target.value)
                              }
                              className="rounded-lg border border-ink-700/15 bg-white px-2 py-1 text-xs font-bold text-ink-900"
                            />
                            <input
                              type="time"
                              value={slot.to}
                              onChange={(e) =>
                                updateSlotTime(day, 'to', e.target.value)
                              }
                              className="rounded-lg border border-ink-700/15 bg-white px-2 py-1 text-xs font-bold text-ink-900"
                            />
                          </div>
                        ) : (
                          <p className="mt-2 text-[11px] text-ink-700/70">
                            Unavailable
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Preferred Activities */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-ink-700">
                  Preferred Volunteer Activities
                </label>
                <div className="flex flex-wrap gap-2">
                  {ACTIVITY_TYPE_OPTIONS.map((opt) => {
                    const selected = preferredActivities.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => togglePreferredActivity(opt.value)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                          selected
                            ? 'text-brand-500 text-brand-500 text-white'
                            : 'text-ink-700/15 bg-white text-ink-700 hover:bg-brand-500/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={savingProfile}>
                  Save Volunteer Profile
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* TAB 4: Organizer Completion Management */}
      {activeTab === 'manage' && canPostOpportunity && (
        <div className="space-y-4">
          {myManagedOps.length === 0 ? (
            <EmptyState
              title="No posted opportunities yet"
              description="Post a transport, feeding, cleaning, or foster shift to coordinate community volunteers."
              action={
                <Button onClick={() => setPostModalOpen(true)}>
                  Post Opportunity
                </Button>
              }
            />
          ) : (
            myManagedOps.map((op) => (
              <Card key={op._id} className="text-ink-700/12">
                <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          op.status === 'completed'
                            ? 'success'
                            : op.status === 'filled'
                            ? 'accent'
                            : 'brand'
                        }
                      >
                        {op.status}
                      </Badge>
                      <span className="text-xs font-bold text-ink-700">
                        {formatDate(op.date)} • {op.location?.city}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-ink-900">
                      {op.title}
                    </h3>
                    <p className="text-xs text-ink-700">
                      Signed-up volunteers ({op.volunteers?.length || 0}/
                      {op.requiredVolunteers}):{' '}
                      {op.volunteers?.length > 0
                        ? op.volunteers.map((v) => v.name || 'Volunteer').join(', ')
                        : 'None yet'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    {op.status !== 'completed' &&
                      attendanceFor !== op._id &&
                      (op.date && new Date(op.date) > endOfToday() ? (
                        <Button size="sm" variant="outline" disabled leftIcon={<Calendar className="h-4 w-4" />}>
                          Mark attendance from {formatDate(op.date)}
                        </Button>
                      ) : (
                        <Button
                          leftIcon={<CheckCircle2 className="h-4 w-4" />}
                          size="sm"
                          disabled={!op.volunteers?.length}
                          onClick={() => openAttendance(op)}
                        >
                          Mark Attendance & Award Hours
                        </Button>
                      ))}
                  </div>
                </CardBody>
                {attendanceFor === op._id && (
                  <div className="space-y-3 border-t border-line px-5 pb-5 pt-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-ink-500">
                      Who came to this shift?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(op.volunteers || [])
                        .filter(
                          (v) =>
                            !(op.completedVolunteers || []).some(
                              (c) => String(c._id || c) === String(v._id || v)
                            )
                        )
                        .map((v) => {
                          const vid = String(v._id || v);
                          const checked = attendees.includes(vid);
                          return (
                            <label
                              key={vid}
                              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                                checked
                                  ? 'border-brand-300 bg-brand-50 text-ink-900'
                                  : 'border-line text-ink-500'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setAttendees((prev) =>
                                    prev.includes(vid)
                                      ? prev.filter((x) => x !== vid)
                                      : [...prev, vid]
                                  )
                                }
                                className="h-4 w-4 accent-brand-500"
                              />
                              {v.name || 'Volunteer'}
                            </label>
                          );
                        })}
                    </div>
                    <div className="flex flex-wrap items-end gap-3">
                      <label className="text-xs font-bold text-ink-900">
                        Hours each
                        <input
                          type="number"
                          min="0.5"
                          max="24"
                          step="0.5"
                          value={attendanceHours}
                          onChange={(e) => setAttendanceHours(e.target.value)}
                          className="ml-2 w-20 rounded-lg border border-line bg-surface px-2 py-1.5 text-sm"
                        />
                      </label>
                      <Button
                        size="sm"
                        loading={actionId === op._id}
                        disabled={attendees.length === 0}
                        onClick={() => handleMarkCompleted(op._id)}
                      >
                        Confirm {attendees.length} attended
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setAttendanceFor(null)}>
                        Cancel
                      </Button>
                    </div>
                    <p className="text-[11px] text-ink-500">
                      Unticked volunteers don&apos;t get hours or badges. The shift is then closed.
                    </p>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      <VolunteerOpportunityModal
        isOpen={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onCreated={() => {
          fetchOpportunities();
          fetchManagedOps();
        }}
      />
    </PageTransition>
  );
};

export default VolunteerPage;
