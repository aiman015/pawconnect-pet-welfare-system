import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import RescueMap from '../components/rescue/RescueMap';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Flag,
  HeartHandshake,
  Inbox,
  MapPin,
  Search,
  ShieldCheck,
  Siren,
  Trash2,
  UserCheck,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import PageTransition from '../components/common/PageTransition';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
  Select,
  SkeletonCard,
  Textarea,
} from '../components/ui';
import SafeImage from '../components/common/SafeImage';
import { RescueStatTile } from '../components/dashboard/RescuerDeskPanels';
import { rescuePhoto } from '../components/rescue/rescueMapShared';
import { IMAGES } from '../constants/images';
import { resolveMediaUrl } from '../utils/media';
import { formatCurrency, formatDate, isCampaignPastDeadline, personInitials } from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/validators';

const AdminOverviewCharts = lazy(() =>
  import('../components/admin/AdminOverviewCharts')
);

const USER_ROLES_OPTIONS = [
  { value: 'owner', label: 'Owner' },
  { value: 'adopter', label: 'Adopter' },
  { value: 'rescuer', label: 'Rescuer / Volunteer' },
  { value: 'vet', label: 'Veterinarian' },
  { value: 'shelter', label: 'Shelter' },
  { value: 'donor', label: 'Donor' },
  { value: 'admin', label: 'Admin' },
];


// Where each moderation item can be opened, and who posted it.
const QUEUE_META = {
  clinics: { label: 'Clinics', link: (i) => `/vets/${i._id}`, fallback: IMAGES.HOSPITAL },
  adoptions: { label: 'Adoptions', link: (i) => `/adoption/${i._id}`, fallback: IMAGES.ADOPTION },
  campaigns: { label: 'Campaigns', link: (i) => `/donate/${i._id}`, fallback: IMAGES.DONATION },
  rescues: { label: 'Rescues', link: (i) => `/rescue/${i._id}`, fallback: IMAGES.RESCUE },
  lostfound: { label: 'Lost & Found', link: (i) => `/lost-found/${i._id}`, fallback: IMAGES.LOST_POSTER },
};
const itemStatus = (item, tab) =>
  item.moderationStatus === 'rejected'
    ? 'rejected'
    : (tab === 'clinics' ? item.isVerified : item.isApproved)
    ? 'approved'
    : 'pending';
const itemOwner = (item) => item.owner || item.postedBy || item.createdBy || item.reporter || item.user || null;
// Photos that ship with the app, so the queue never waits on an outside photo site.
const LOCAL_CLINIC_PHOTOS = [IMAGES.HOSPITAL, IMAGES.VET_HOSPITAL_ALT, IMAGES.VET_CHECKUP, IMAGES.VET_PUPPY];
const itemPhoto = (item, tab, index = 0) => {
  if (tab === 'rescues') return rescuePhoto(item).src;
  const own = resolveMediaUrl(item.photos?.[0] || item.photo || item.images?.[0]);
  if (own) return own;
  if (tab === 'clinics') return LOCAL_CLINIC_PHOTOS[index % LOCAL_CLINIC_PHOTOS.length];
  return QUEUE_META[tab]?.fallback;
};

const STATUS_PILL = {
  pending: 'bg-accent-50 text-ink-900',
  approved: 'bg-brand-500 text-white',
  rejected: 'bg-danger-50 text-danger',
};

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, delay: Math.min(i, 8) * 0.04 },
});

const AdminDashboardPage = () => {
  const { user: currentAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Overview & Rescue & Donation data
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [statsData, setStatsData] = useState(null);

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [rescueStatusFilter, setRescueStatusFilter] = useState('all');
  const [rescueUrgencyFilter, setRescueUrgencyFilter] = useState('all');
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  // Role changes and (de)activation ask first: one wrong click could make someone an admin.
  const [roleChange, setRoleChange] = useState(null); // { user, nextRole }
  const [statusTarget, setStatusTarget] = useState(null);
  const [queueStatus, setQueueStatus] = useState('pending');
  // Start loading the map in the background as soon as the page is idle, so the
  // Rescues tab opens with the map already ready instead of waiting on Google Maps.
  const [warmMap, setWarmMap] = useState(false);
  useEffect(() => {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => setWarmMap(true));
    return () => cancel(id);
  }, []);

  // Moderation & Flags state
  const [modLoading, setModLoading] = useState(false);
  const [modQueueTab, setModQueueTab] = useState('clinics');
  const [queues, setQueues] = useState({
    clinics: [],
    adoptions: [],
    campaigns: [],
    rescues: [],
    lostfound: [],
  });
  const [flags, setFlags] = useState([]);
  const [rejectModal, setRejectModal] = useState(null); // { type, id, label }
  const [rejectReason, setRejectReason] = useState('');
  const [deleteContentTarget, setDeleteContentTarget] = useState(null);

  // Audit Log state
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsPage, setLogsPage] = useState(1);
  const [logsPagination, setLogsPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchAdminStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const { data } = await api.get('/admin/stats');
      setStatsData(data.data);
    } catch (err) {
      setStatsError(getFriendlyErrorMessage(err));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: {
          search: userSearch.trim() || undefined,
          role: userRoleFilter,
          isActive: userStatusFilter,
          page: userPage,
          limit: 12,
        },
      });
      setUsers(data.data.users || []);
      setUserPagination(data.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, userRoleFilter, userStatusFilter, userPage]);

  const fetchModeration = useCallback(async () => {
    setModLoading(true);
    try {
      const { data } = await api.get('/admin/moderation');
      setQueues(data.data.queues || {});
      setFlags(data.data.flags || []);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    } finally {
      setModLoading(false);
    }
  }, []);

  const fetchAuditLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const { data } = await api.get('/admin/audit-logs', {
        params: { page: logsPage, limit: 20 },
      });
      setLogs(data.data.logs || []);
      setLogsPagination(data.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    } finally {
      setLogsLoading(false);
    }
  }, [logsPage]);

  useEffect(() => {
    fetchAdminStats();
    fetchModeration();
  }, [fetchAdminStats, fetchModeration]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const handleToggleUserStatus = async (u) => {
    setStatusTarget(null);
    try {
      await api.patch(`/admin/users/${u._id}/status`, { isActive: !u.isActive });
      toast.success(`User ${!u.isActive ? 'activated' : 'deactivated'}`);
      fetchUsers();
      fetchAuditLogs();
      fetchAdminStats();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    }
  };

  const handleRoleChange = async (u, nextRole) => {
    setRoleChange(null);
    if (u.role === nextRole) return;
    try {
      await api.patch(`/admin/users/${u._id}/role`, { role: nextRole });
      toast.success(`Updated ${u.name}'s role to ${nextRole}`);
      fetchUsers();
      fetchAuditLogs();
      fetchAdminStats();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return;
    try {
      await api.delete(`/admin/users/${deleteUserTarget._id}`);
      toast.success('User deleted cleanly');
      setDeleteUserTarget(null);
      fetchUsers();
      fetchAuditLogs();
      fetchAdminStats();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    }
  };

  const handleModerate = async (type, id, decision, reason = '') => {
    try {
      await api.patch(`/admin/moderation/${type}/${id}`, {
        decision,
        reason,
      });
      toast.success(`Item ${decision === 'approve' ? 'approved' : 'rejected'}`);
      setRejectModal(null);
      setRejectReason('');
      fetchModeration();
      fetchAuditLogs();
      fetchAdminStats();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    }
  };

  const handleDeleteModeratedContent = async () => {
    if (!deleteContentTarget) return;
    try {
      await api.delete(
        `/admin/moderation/${deleteContentTarget.type}/${deleteContentTarget.id}`
      );
      toast.success('Inappropriate content deleted');
      setDeleteContentTarget(null);
      fetchModeration();
      fetchAuditLogs();
      fetchAdminStats();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    }
  };

  const handleResolveFlag = async (flagId, action) => {
    try {
      await api.patch(`/admin/flags/${flagId}`, { action });
      toast.success(
        action === 'remove_content'
          ? 'Flagged content deleted & flag resolved'
          : 'Flag dismissed cleanly'
      );
      fetchModeration();
      fetchAuditLogs();
      fetchAdminStats();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err));
    }
  };

  const overview = statsData?.overview || {};
  const charts = statsData?.charts || {};
  const rescueList = statsData?.rescueMonitoring || [];
  // FR-ADM-06: filter rescue cases by status and urgency
  const filteredRescues = rescueList.filter(
    (r) =>
      (rescueStatusFilter === 'all' || r.status === rescueStatusFilter) &&
      (rescueUrgencyFilter === 'all' || r.urgency === rescueUrgencyFilter)
  );
  const donationsOverview = statsData?.donationsOverview || {};

  const pendingFlagsCount = flags.filter((f) => f.status === 'pending').length;

  const queueSingularMap = {
    clinics: 'clinic',
    adoptions: 'adoption',
    campaigns: 'campaign',
    rescues: 'rescue',
    lostfound: 'lostfound',
  };

  const pendingCounts = useMemo(() => {
    const out = {};
    Object.keys(QUEUE_META).forEach((key) => {
      out[key] = (queues[key] || []).filter((i) => itemStatus(i, key) === 'pending').length;
    });
    return out;
  }, [queues]);
  const totalPending = Object.values(pendingCounts).reduce((n, v) => n + v, 0);
  const activeRescues = rescueList.filter((r) => r.status !== 'resolved').length;

  const allQueueItems = queues[modQueueTab] || [];
  const currentQueueItems = allQueueItems.filter(
    (i) => queueStatus === 'all' || itemStatus(i, modQueueTab) === queueStatus
  );

  const openQueue = (key) => {
    setModQueueTab(key);
    setQueueStatus('pending');
    setActiveTab('approvals');
  };

  const heroStats = [
    { label: 'Waiting for approval', value: totalPending, onClick: () => openQueue(Object.keys(pendingCounts).find((k) => pendingCounts[k]) || 'clinics') },
    { label: 'Open reports', value: pendingFlagsCount, onClick: () => setActiveTab('flags') },
    { label: 'Active rescues', value: activeRescues, onClick: () => setActiveTab('rescues') },
    { label: 'Users', value: overview.totalUsers || 0, onClick: () => setActiveTab('users') },
  ];

  const mainTabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'approvals', label: 'Approvals', icon: Inbox, count: totalPending },
    { id: 'flags', label: 'Reports', icon: Flag, count: pendingFlagsCount },
    { id: 'users', label: 'Users', icon: Users, count: userPagination.total || overview.totalUsers || 0 },
    { id: 'rescues', label: 'Rescues', icon: Siren, count: rescueList.length },
    { id: 'donations', label: 'Donations', icon: HeartHandshake },
    { id: 'audit', label: 'Audit Log', icon: ClipboardList },
  ];

  return (
    <PageTransition className="space-y-6">
      {warmMap && activeTab !== 'rescues' && (
        <div aria-hidden="true" className="pointer-events-none fixed -left-[9999px] top-0 h-40 w-40 opacity-0">
          <RescueMap rescues={[]} heightClass="h-40" zoom={6} />
        </div>
      )}
      {/* Photo header with live counts */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl shadow-soft-lg"
      >
        <div className="absolute inset-0">
          <SafeImage src={IMAGES.HERO_PACK} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover" style={{ objectPosition: '60% 40%' }} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-brand-900 via-brand-900/90 to-brand-900/40" />
        <div className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
              <ShieldCheck className="h-3.5 w-3.5" /> Administrator Command Center
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">Platform Control Room</h1>
            <p className="mt-2 text-sm text-white/80">
              Approve new listings, handle reports, manage accounts and keep an eye on every rescue, all in one place.
            </p>
            <Button
              size="sm"
              className="mt-4"
              variant="secondary"
              onClick={() => {
                fetchAdminStats();
                fetchModeration();
              }}
              leftIcon={<Activity className="h-4 w-4" />}
            >
              Refresh
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[460px]">
            {heroStats.map((st, i) => (
              <motion.button
                key={st.label}
                type="button"
                onClick={st.onClick}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.06 }}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-white/15 bg-white/10 px-3 py-3 text-left text-white backdrop-blur transition hover:bg-white/20"
              >
                <span className="block font-display text-2xl font-bold">{st.value}</span>
                <span className="block text-[11px] font-bold leading-tight text-white/75">{st.label}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </motion.header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-2xl border border-line bg-surface p-1 shadow-sm">
        {mainTabs.map((t) => {
          const on = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors sm:text-sm ${
                on ? 'text-white' : 'text-ink-700 hover:text-ink-900'
              }`}
            >
              {on && (
                <motion.span
                  layoutId="admin-tab"
                  className="absolute inset-0 rounded-xl bg-brand-500 shadow-sm"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <t.icon className="relative h-4 w-4" />
              <span className="relative">{t.label}</span>
              {typeof t.count === 'number' && (
                <span
                  className={`relative rounded-full px-1.5 py-0.5 text-[10px] ${
                    on ? 'bg-white/20' : t.count && ['approvals', 'flags'].includes(t.id) ? 'bg-danger text-white' : 'bg-surface-2'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {statsLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : statsError ? (
            <ErrorState message={statsError} onRetry={fetchAdminStats} />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {[
                  { label: 'Users', value: overview.totalUsers || 0, note: `${overview.activeUsers || 0} active accounts`, image: IMAGES.FRIENDS },
                  { label: 'Registered Pets', value: overview.totalPets || 0, note: `${overview.totalAdoptions || 0} adoption listings`, image: IMAGES.DOG_CAT_FRIENDS },
                  { label: 'Donations', value: formatCurrency(overview.donationsTotal || 0), note: `${overview.donationsCount || 0} gifts recorded`, image: IMAGES.DONATION },
                  { label: 'Reunited', value: `${overview.reunitedRate || 0}%`, note: `${overview.lostFoundReunited || 0} of ${overview.lostFoundTotal || 0} lost & found posts`, image: IMAGES.LOST_DOG },
                ].map((stat, i) => (
                  <RescueStatTile key={stat.label} stat={stat} index={i} />
                ))}
              </div>

              {/* Needs your attention */}
              <Card className="border-line">
                <CardHeader>
                  <h2 className="font-display text-xl font-bold text-ink-900">Needs your attention</h2>
                  <span className="text-xs font-bold text-ink-500">
                    {totalPending + pendingFlagsCount === 0 ? 'All clear' : `${totalPending + pendingFlagsCount} item${totalPending + pendingFlagsCount === 1 ? '' : 's'} waiting`}
                  </span>
                </CardHeader>
                <CardBody>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      ...Object.entries(QUEUE_META).map(([key, meta]) => ({
                        key,
                        label: meta.label,
                        count: pendingCounts[key],
                        image: meta.fallback,
                        onClick: () => openQueue(key),
                      })),
                      { key: 'flags', label: 'Reports', count: pendingFlagsCount, image: IMAGES.STRAY, onClick: () => setActiveTab('flags') },
                    ].map((q, i) => (
                      <motion.button
                        key={q.key}
                        type="button"
                        onClick={q.onClick}
                        {...rise(i)}
                        whileHover={{ y: -4 }}
                        className="group relative h-28 overflow-hidden rounded-2xl text-left shadow-sm"
                      >
                        <div className="absolute inset-0">
                          <SafeImage src={q.image} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                        </div>
                        <div className={`absolute inset-0 bg-gradient-to-t ${q.count ? 'from-brand-900/95 via-brand-900/60' : 'from-ink-900/80 via-ink-900/40'} to-transparent`} />
                        <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                          <p className="font-display text-2xl font-bold text-white">{q.count}</p>
                          <p className="text-xs font-bold text-white/85">{q.label}</p>
                        </div>
                        {q.count > 0 && (
                          <span className="absolute right-2 top-2 h-2.5 w-2.5 animate-pulse rounded-full bg-accent-500" />
                        )}
                      </motion.button>
                    ))}
                  </div>
                </CardBody>
              </Card>

              <Suspense
                fallback={
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <SkeletonCard />
                    <SkeletonCard />
                  </div>
                }
              >
                <AdminOverviewCharts charts={charts} />
              </Suspense>
            </>
          )}
        </div>
      )}

      {/* USERS */}
      {activeTab === 'users' && (
        <Card className="border-line">
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  placeholder="Search name, email, city..."
                  className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3 text-sm text-ink-900 focus:border-brand-500 focus:outline-none"
                />
              </div>
              <Select
                options={[{ value: 'all', label: 'All Roles' }, ...USER_ROLES_OPTIONS]}
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value);
                  setUserPage(1);
                }}
              />
              <Select
                options={[
                  { value: 'all', label: 'All Account Statuses' },
                  { value: 'true', label: 'Active Only' },
                  { value: 'false', label: 'Deactivated Only' },
                ]}
                value={userStatusFilter}
                onChange={(e) => {
                  setUserStatusFilter(e.target.value);
                  setUserPage(1);
                }}
              />
            </div>

            {usersLoading ? (
              <SkeletonCard />
            ) : users.length === 0 ? (
              <EmptyState title="No users match these filters" />
            ) : (
              <div className="space-y-2">
                {users.map((u, i) => {
                  const isSelf = u._id === currentAdmin?._id;
                  return (
                    <motion.div
                      key={u._id}
                      {...rise(i)}
                      className={`flex flex-col gap-3 rounded-2xl border p-3 transition hover:shadow-sm sm:flex-row sm:items-center ${
                        u.isActive ? 'border-line bg-surface' : 'border-danger/20 bg-danger-50/40'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white ${u.isActive ? 'bg-brand-500' : 'bg-ink-500'}`}>
                          {personInitials(u.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-ink-900">
                            {u.name} {isSelf && <span className="font-semibold text-ink-500">(You)</span>}
                          </p>
                          <p className="truncate text-xs text-ink-500">
                            {u.email} · {u.city || 'No city'}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Role of ${u.name}`}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => setRoleChange({ user: u, nextRole: e.target.value })}
                          className="rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-900 disabled:opacity-50"
                        >
                          {USER_ROLES_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${u.isActive ? 'bg-brand-50 text-brand-700' : 'bg-danger-50 text-danger'}`}>
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </span>
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={isSelf}
                          onClick={() => setStatusTarget(u)}
                          leftIcon={u.isActive ? <UserX className="h-3.5 w-3.5 text-danger" /> : <UserCheck className="h-3.5 w-3.5 text-brand-600" />}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button size="xs" variant="danger" disabled={isSelf} aria-label={`Delete ${u.name}`} onClick={() => setDeleteUserTarget(u)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            <Pagination currentPage={userPagination.page} totalPages={userPagination.pages} onPageChange={setUserPage} />
          </CardBody>
        </Card>
      )}

      {/* APPROVALS */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {Object.entries(QUEUE_META).map(([key, meta]) => {
              const on = modQueueTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setModQueueTab(key)}
                  className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 text-left text-sm font-bold transition ${
                    on ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-line bg-surface text-ink-700 hover:border-brand-300'
                  }`}
                >
                  <span>{meta.label}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${pendingCounts[key] ? 'bg-danger text-white' : 'bg-surface-2 text-ink-500'}`}>
                    {pendingCounts[key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['pending', 'approved', 'rejected', 'all'].map((st) => {
              const n = st === 'all' ? allQueueItems.length : allQueueItems.filter((i) => itemStatus(i, modQueueTab) === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setQueueStatus(st)}
                  className={`rounded-full border px-3 py-1 text-xs font-bold capitalize transition ${
                    queueStatus === st ? 'border-brand-500 bg-brand-500 text-white' : 'border-line bg-surface text-ink-700 hover:border-brand-300'
                  }`}
                >
                  {st === 'pending' ? 'Waiting' : st} <span className="opacity-75">{n}</span>
                </button>
              );
            })}
          </div>

          {modLoading ? (
            <SkeletonCard />
          ) : currentQueueItems.length === 0 ? (
            <Card className="border-line">
              <CardBody>
                <EmptyState
                  title={queueStatus === 'pending' ? 'Nothing waiting here' : 'No items in this list'}
                  description={queueStatus === 'pending' ? 'Everything in this queue has been reviewed.' : 'Try another filter.'}
                />
              </CardBody>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {currentQueueItems.map((item, i) => {
                const singular = queueSingularMap[modQueueTab];
                const status = itemStatus(item, modQueueTab);
                const owner = itemOwner(item);
                const title =
                  item.title || item.name || item.petName || (item.animalType ? `${item.animalType} rescue` : `${singular} item`);
                const place =
                  item.area ||
                  item.location?.area ||
                  item.city ||
                  item.location?.city ||
                  item.lastSeenOrFoundLocation?.city ||
                  '';
                const city = item.city || item.location?.city || item.lastSeenOrFoundLocation?.city || '';
                return (
                  <motion.div
                    key={item._id}
                    {...rise(i)}
                    className={`group flex gap-3 overflow-hidden rounded-2xl border bg-surface p-3 shadow-sm transition hover:shadow-soft-lg ${
                      status === 'pending' ? 'border-brand-300' : 'border-line'
                    }`}
                  >
                    <Link to={QUEUE_META[modQueueTab].link(item)} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                      <div className="absolute inset-0">
                        <SafeImage
                          src={itemPhoto(item, modQueueTab, i)}
                          alt=""
                          loading="lazy"
                          wrapperClassName="h-full w-full"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      </div>
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold capitalize ${STATUS_PILL[status]}`}>
                          {status === 'pending' ? 'Waiting for review' : status}
                        </span>
                        <span className="text-[11px] text-ink-500">{formatDate(item.createdAt)}</span>
                      </div>
                      <Link to={QUEUE_META[modQueueTab].link(item)} className="mt-1 line-clamp-1 font-display text-base font-bold capitalize text-ink-900 hover:text-brand-700">
                        {title}
                      </Link>
                      <p className="flex items-center gap-1 truncate text-xs text-ink-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {[place, city !== place ? city : ''].filter(Boolean).join(', ') || 'No location'}
                      </p>
                      {owner && (
                        <p className="truncate text-xs text-ink-500">
                          By <span className="font-bold text-ink-900">{owner.name || 'Member'}</span>
                          {owner.email ? ` · ${owner.email}` : ''}
                        </p>
                      )}
                      {item.moderationReason && status === 'rejected' && (
                        <p className="mt-1 line-clamp-2 text-xs font-semibold text-danger">Reason: {item.moderationReason}</p>
                      )}
                      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
                        {status !== 'approved' && (
                          <Button size="xs" onClick={() => handleModerate(singular, item._id, 'approve')} leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                            Approve
                          </Button>
                        )}
                        {status !== 'rejected' && (
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setRejectModal({ type: singular, id: item._id, label: title });
                              setRejectReason('');
                            }}
                            leftIcon={<XCircle className="h-3.5 w-3.5 text-danger" />}
                          >
                            Reject
                          </Button>
                        )}
                        <Link to={QUEUE_META[modQueueTab].link(item)}>
                          <Button size="xs" variant="ghost" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                            Open
                          </Button>
                        </Link>
                        <Button
                          size="xs"
                          variant="ghost"
                          className="ml-auto text-danger"
                          aria-label={`Delete ${title}`}
                          onClick={() => setDeleteContentTarget({ type: singular, id: item._id, label: title })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* RESCUES */}
      {activeTab === 'rescues' && (
        <div className="space-y-6">
          <Card className="border-line">
            <CardBody className="flex flex-wrap items-end gap-3">
              <Select
                label="Status"
                wrapperClassName="w-full sm:w-56"
                value={rescueStatusFilter}
                onChange={(e) => setRescueStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'reported', label: 'Reported' },
                  { value: 'rescuer-assigned', label: 'Rescuer Assigned' },
                  { value: 'transported', label: 'Transported' },
                  { value: 'at-vet-clinic', label: 'At Vet Clinic' },
                  { value: 'recovering', label: 'Recovering' },
                  { value: 'ready-for-adoption', label: 'Ready for Adoption' },
                  { value: 'resolved', label: 'Resolved' },
                ]}
              />
              <Select
                label="Urgency"
                wrapperClassName="w-full sm:w-48"
                value={rescueUrgencyFilter}
                onChange={(e) => setRescueUrgencyFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Urgencies' },
                  { value: 'critical', label: 'Critical' },
                  { value: 'high', label: 'High' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'low', label: 'Low' },
                ]}
              />
              {(rescueStatusFilter !== 'all' || rescueUrgencyFilter !== 'all') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRescueStatusFilter('all');
                    setRescueUrgencyFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              )}
              <p className="text-xs font-bold text-ink-700 sm:ml-auto">
                Showing {filteredRescues.length} of {rescueList.length} cases
              </p>
            </CardBody>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="min-w-0 overflow-hidden border-line lg:col-span-7">
              <CardHeader>
                <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink-900">
                  <MapPin className="h-5 w-5 text-brand-500" />
                  Live Rescue Map
                </h2>
              </CardHeader>
              <div className="p-4 pt-0">
                <RescueMap rescues={filteredRescues} heightClass="h-80 lg:h-[460px]" zoom={6} showLegend fitToRescues />
              </div>
            </Card>
            <Card className="min-w-0 border-line lg:col-span-5">
              <CardHeader>
                <h2 className="font-display text-lg font-bold text-ink-900">Cases</h2>
              </CardHeader>
              <CardBody className="space-y-2">
                {filteredRescues.length === 0 && (
                  <p className="py-6 text-center text-sm text-ink-500">No rescue cases match these filters.</p>
                )}
                {filteredRescues.slice(0, 8).map((r, i) => {
                  const photo = rescuePhoto(r);
                  const hot = r.urgency === 'critical' || r.urgency === 'high';
                  return (
                    <motion.div key={r._id} {...rise(i)}>
                      <Link to={`/rescue/${r._id}`} className="group flex items-center gap-3 rounded-2xl border border-line p-2.5 transition hover:border-brand-300 hover:shadow-sm">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                          <SafeImage src={photo.src} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover" style={{ objectPosition: photo.position }} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold capitalize text-ink-900">
                            {r.animalType} · {r.location?.city}
                          </span>
                          <span className="block truncate text-[11px] capitalize text-ink-500">
                            {r.status?.replace(/-/g, ' ')} · {r.assignedRescuer?.name || 'Not claimed yet'}
                          </span>
                        </span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold capitalize ${hot ? 'bg-danger-50 text-danger' : 'bg-surface-2 text-ink-700'}`}>
                          {r.urgency}
                        </span>
                      </Link>
                    </motion.div>
                  );
                })}
                {filteredRescues.length > 8 && (
                  <Link to="/rescue" className="flex items-center justify-center gap-1 pt-1 text-xs font-bold text-brand-600 hover:underline">
                    See all {filteredRescues.length} cases <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* DONATIONS */}
      {activeTab === 'donations' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="min-w-0 border-line">
            <CardHeader>
              <h2 className="font-display text-lg font-bold text-ink-900">Top Campaigns</h2>
              <span className="text-xs font-bold text-ink-500">{formatCurrency(overview.donationsTotal || 0)} raised</span>
            </CardHeader>
            <CardBody className="space-y-3">
              {(donationsOverview.topCampaigns || []).length === 0 && (
                <p className="py-6 text-center text-sm text-ink-500">No campaigns yet.</p>
              )}
              {(donationsOverview.topCampaigns || []).map((c, i) => {
                const expired = c.status === 'active' && isCampaignPastDeadline(c);
                const pct = c.targetAmount ? Math.min(100, Math.round(((c.collectedAmount || 0) / c.targetAmount) * 100)) : 0;
                return (
                  <motion.div key={c._id} {...rise(i)}>
                    <Link to={`/donate/${c._id}`} className="group flex gap-3 rounded-2xl border border-line p-3 transition hover:border-brand-300 hover:shadow-sm">
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                        <SafeImage src={resolveMediaUrl(c.photo) || IMAGES.DONATION} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="line-clamp-1 text-sm font-bold text-ink-900">{c.title}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold capitalize ${c.status === 'completed' ? 'bg-brand-500 text-white' : expired ? 'bg-surface-2 text-ink-500' : 'bg-brand-50 text-brand-700'}`}>
                            {expired ? 'Deadline passed' : c.status}
                          </span>
                        </span>
                        <span className="block text-[11px] text-ink-500">
                          {formatCurrency(c.collectedAmount)} of {formatCurrency(c.targetAmount)} · {c.donorCount || 0} donors
                        </span>
                        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2">
                          <motion.span className="block h-full rounded-full bg-brand-500" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
                        </span>
                      </span>
                    </Link>
                  </motion.div>
                );
              })}
            </CardBody>
          </Card>

          <Card className="min-w-0 border-line">
            <CardHeader>
              <h2 className="font-display text-lg font-bold text-ink-900">Recent Donations</h2>
            </CardHeader>
            <CardBody className="space-y-2">
              {(donationsOverview.recentDonations || []).length === 0 && (
                <p className="py-6 text-center text-sm text-ink-500">No donations yet.</p>
              )}
              {(donationsOverview.recentDonations || []).map((d, i) => (
                <motion.div key={d._id} {...rise(i)} className="flex items-center gap-3 rounded-2xl border border-line p-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-extrabold text-brand-700">
                    {d.isAnonymous ? '?' : personInitials(d.donorName || 'Donor')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink-900">
                      {d.isAnonymous ? 'Anonymous' : d.donorName} → {d.campaign?.petName || d.campaign?.title || 'Campaign'}
                    </span>
                    <span className="block truncate text-[11px] text-ink-500">
                      {d.receiptNumber} · {formatDate(d.createdAt)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-extrabold text-brand-700">{formatCurrency(d.amount)}</span>
                </motion.div>
              ))}
            </CardBody>
          </Card>
        </div>
      )}

      {/* REPORTS (FLAGS) */}
      {activeTab === 'flags' && (
        <div className="space-y-3">
          {flags.length === 0 ? (
            <Card className="border-line">
              <CardBody>
                <EmptyState title="No reports yet" description="When members report a post, it appears here for review." />
              </CardBody>
            </Card>
          ) : (
            flags.map((flag, i) => (
              <motion.div
                key={flag._id}
                {...rise(i)}
                className={`flex flex-col gap-3 rounded-2xl border bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between ${
                  flag.status === 'pending' ? 'border-danger/30' : 'border-line opacity-80'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold capitalize ${flag.status === 'pending' ? 'bg-danger text-white' : 'bg-surface-2 text-ink-500'}`}>
                      {flag.status === 'pending' ? 'Needs review' : flag.status?.replace(/_/g, ' ')}
                    </span>
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink-700">{flag.targetType}</span>
                    <span className="text-xs font-bold capitalize text-ink-700">Reason: {flag.reason}</span>
                  </div>
                  <p className="font-display text-base font-bold text-ink-900">{flag.targetTitle || 'Reported item'}</p>
                  <p className="text-xs text-ink-500">
                    Reported by {flag.reporter?.name || 'Member'} ({flag.reporter?.email}) · {formatDate(flag.createdAt)}
                  </p>
                  {flag.details && <p className="rounded-xl bg-surface-2/50 p-2 text-xs text-ink-900">&ldquo;{flag.details}&rdquo;</p>}
                </div>
                {flag.status === 'pending' && (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleResolveFlag(flag._id, 'dismiss')}>
                      Dismiss
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleResolveFlag(flag._id, 'remove_content')} leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}>
                      Remove content
                    </Button>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* AUDIT LOG */}
      {activeTab === 'audit' && (
        <Card className="border-line">
          <CardHeader>
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink-900">
              <ClipboardList className="h-5 w-5 text-brand-500" />
              Admin Activity Log
            </h2>
          </CardHeader>
          <CardBody className="space-y-4">
            {logsLoading ? (
              <SkeletonCard />
            ) : logs.length === 0 ? (
              <EmptyState title="No admin actions recorded yet" />
            ) : (
              <ol className="relative space-y-3 border-l-2 border-line pl-5">
                {logs.map((log, i) => (
                  <motion.li key={log._id} {...rise(i)} className="relative">
                    <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-surface bg-brand-500" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold capitalize text-brand-700">
                        {log.action?.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[11px] text-ink-500">
                        {formatDate(log.createdAt)} · by {log.admin?.name || 'Admin'}
                      </span>
                    </div>
                    <p className="mt-0.5 break-words text-sm font-bold text-ink-900">{log.targetLabel || log.targetType}</p>
                    {log.reason && <p className="text-xs text-ink-500">{log.reason}</p>}
                  </motion.li>
                ))}
              </ol>
            )}
            <Pagination currentPage={logsPagination.page} totalPages={logsPagination.pages} onPageChange={setLogsPage} />
          </CardBody>
        </Card>
      )}

      {/* Reject With Reason */}
      <Modal
        isOpen={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        size="md"
        title={`Reject ${rejectModal?.type === 'lostfound' ? 'post' : rejectModal?.type || 'submission'}`}
        subtitle={`Tell the poster why "${rejectModal?.label}" can't be approved.`}
      >
        <div className="space-y-4">
          <Textarea
            label="Reason (required)"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="For example: the phone number doesn't work, please add a valid one."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRejectModal(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!rejectReason.trim()}
              onClick={() => handleModerate(rejectModal.type, rejectModal.id, 'reject', rejectReason)}
            >
              Reject
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(roleChange)}
        onClose={() => setRoleChange(null)}
        onConfirm={() => handleRoleChange(roleChange.user, roleChange.nextRole)}
        variant="warning"
        title="Change this user's role?"
        message={
          roleChange
            ? `${roleChange.user.name} will change from ${roleChange.user.role} to ${roleChange.nextRole}.${
                roleChange.nextRole === 'admin' ? ' Admins can manage every user and all content.' : ''
              }`
            : ''
        }
        confirmLabel="Change role"
      />

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={() => handleToggleUserStatus(statusTarget)}
        variant={statusTarget?.isActive ? 'danger' : 'success'}
        title={statusTarget?.isActive ? 'Deactivate this account?' : 'Activate this account?'}
        message={
          statusTarget?.isActive
            ? `${statusTarget?.name} won't be able to sign in until you activate the account again.`
            : `${statusTarget?.name} will be able to sign in again.`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={handleDeleteUser}
        title="Delete this user account?"
        message={`Permanently delete ${deleteUserTarget?.name} (${deleteUserTarget?.email})? This is recorded in the Audit Log.`}
        confirmLabel="Delete user"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={Boolean(deleteContentTarget)}
        onClose={() => setDeleteContentTarget(null)}
        onConfirm={handleDeleteModeratedContent}
        title="Delete this content?"
        message={`Remove "${deleteContentTarget?.label}" permanently from PawConnect?`}
        confirmLabel="Delete"
        variant="danger"
      />
    </PageTransition>
  );
};

export default AdminDashboardPage;