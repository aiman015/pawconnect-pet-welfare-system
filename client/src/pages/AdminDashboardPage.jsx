import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import RescueMap from '../components/rescue/RescueMap';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Flag,
  HeartHandshake,
  MapPin,
  PawPrint,
  Search,
  ShieldCheck,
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
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
  ProgressBar,
  Select,
  SkeletonCard,
  Tabs,
  Textarea,
} from '../components/ui';
import { formatCurrency, formatDate } from '../utils/formatters';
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

  const mainTabs = [
    { id: 'overview', label: 'Overview & Charts' },
    { id: 'users', label: `Users (${userPagination.total || overview.totalUsers || 0})` },
    { id: 'approvals', label: 'Approval Queue' },
    { id: 'rescues', label: `Rescue Monitor (${rescueList.length})` },
    { id: 'donations', label: 'Donations' },
    { id: 'flags', label: `Flagged Content (${pendingFlagsCount})` },
    { id: 'audit', label: 'Audit Log' },
  ];

  const queueSingularMap = {
    clinics: 'clinic',
    adoptions: 'adoption',
    campaigns: 'campaign',
    rescues: 'rescue',
    lostfound: 'lostfound',
  };

  const currentQueueItems = queues[modQueueTab] || [];

  return (
    <PageTransition className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-ink-700/10 bg-gradient-to-br from-[#0B2B24] via-[#0E2F27] to-[#1F6F5C] p-6 text-white shadow-soft-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Badge variant="accent">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              Administrator Command Center
            </Badge>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Platform Governance, Moderation &amp; Welfare Analytics
            </h1>
            <p className="text-xs text-white/80 sm:text-sm">
              Manage users, review clinic &amp; post approvals, inspect rescue
              pipelines, resolve content flags, and audit every administrative action.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={fetchAdminStats}>
            <Activity className="h-4 w-4" />
            Refresh Analytics
          </Button>
        </div>
      </div>

      <Tabs tabs={mainTabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* SECTION 1: OVERVIEW & RECHARTS ANALYTICS */}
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
              {/* KPI Stat Cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  {
                    label: 'Total Users',
                    value: overview.totalUsers || 0,
                    note: `${overview.activeUsers || 0} active accounts`,
                    icon: Users,
                                        tone: 'bg-brand-50 text-brand-500',
                  },
                  {
                    label: 'Registered Pets',
                    value: overview.totalPets || 0,
                    note: `${overview.totalClinics || 0} partner vet clinics`,
                    icon: PawPrint,
                    tone: 'bg-success/20 text-brand-800',
                  },
                  {
                    label: 'Simulated Donations',
                    value: formatCurrency(overview.donationsTotal || 0),
                    note: `${overview.donationsCount || 0} gifts recorded`,
                    icon: HeartHandshake,
                    tone: 'bg-accent-500/25 text-amber-900',
                  },
                  {
                    label: 'Lost & Found Reunited',
                    value: `${overview.reunitedRate || 0}%`,
                    note: `${overview.lostFoundReunited || 0} of ${overview.lostFoundTotal || 0} posts • ${pendingFlagsCount} pending flags`,
                    icon: Flag,
                    tone: 'bg-info/20 text-sky-800',
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <Card key={stat.label} className="border-ink-700/10">
                      <CardBody className="flex items-start gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${stat.tone}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-xl font-extrabold text-ink-900">
                            {stat.value}
                          </p>
                          <p className="text-xs font-bold text-ink-900">
                            {stat.label}
                          </p>
                          <p className="text-[11px] text-ink-700">{stat.note}</p>
                        </div>
                      </CardBody>
                    </Card>
                  );
                })}
              </div>

              {/* Lazy-loaded Charts Grid */}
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

      {/* SECTION 2: USERS MANAGEMENT TABLE */}
      {activeTab === 'users' && (
        <Card className="border-ink-700/10">
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  placeholder="Search name, email, city..."
                  className="w-full rounded-xl border border-ink-700/15 bg-surface py-2.5 pl-10 pr-3 text-xs font-semibold text-ink-900 focus:border-brand-500 focus:outline-none"
                />
              </div>
              <Select
                options={[
                  { value: 'all', label: 'All Roles' },
                  ...USER_ROLES_OPTIONS,
                ]}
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
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-ink-700/10 text-ink-700 uppercase">
                      <th className="py-3 pr-3">User</th>
                      <th className="py-3 pr-3">City</th>
                      <th className="py-3 pr-3">Role</th>
                      <th className="py-3 pr-3">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-ink-700/10">
                    {users.map((u) => {
                      const isSelf = u._id === currentAdmin?._id;
                      return (
                        <tr key={u._id}>
                          <td className="py-3 pr-3">
                            <p className="font-extrabold text-ink-900">
                              {u.name} {isSelf && '(You)'}
                            </p>
                            <p className="text-ink-700">{u.email}</p>
                          </td>
                          <td className="py-3 pr-3 text-ink-700">
                            {u.city || '—'}
                          </td>
                          <td className="py-3 pr-3">
                            <select
                              value={u.role}
                              disabled={isSelf}
                              onChange={(e) => handleRoleChange(u, e.target.value)}
                              className="rounded-lg border border-ink-700/15 bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-900 disabled:opacity-50"
                            >
                              {USER_ROLES_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pr-3">
                            <Badge variant={u.isActive ? 'success' : 'danger'}>
                              {u.isActive ? 'Active' : 'Deactivated'}
                            </Badge>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isSelf}
                                onClick={() => handleToggleUserStatus(u)}
                              >
                                {u.isActive ? (
                                  <>
                                    <UserX className="h-3.5 w-3.5 text-danger" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5 success" />
                                    Activate
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={isSelf}
                                onClick={() => setDeleteUserTarget(u)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={userPagination.page}
              totalPages={userPagination.pages}
              onPageChange={setUserPage}
            />
          </CardBody>
        </Card>
      )}

      {/* SECTION 3: APPROVAL QUEUE TABS */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <Tabs
            tabs={[
              { id: 'clinics', label: `Clinics (${queues.clinics?.length || 0})` },
              { id: 'adoptions', label: `Adoptions (${queues.adoptions?.length || 0})` },
              { id: 'campaigns', label: `Campaigns (${queues.campaigns?.length || 0})` },
              { id: 'rescues', label: `Rescues (${queues.rescues?.length || 0})` },
              { id: 'lostfound', label: `Lost & Found (${queues.lostfound?.length || 0})` },
            ]}
            activeTab={modQueueTab}
            onChange={setModQueueTab}
          />

          {modLoading ? (
            <SkeletonCard />
          ) : currentQueueItems.length === 0 ? (
            <EmptyState title="No items in this moderation queue" />
          ) : (
            <div className="space-y-3">
              {currentQueueItems.map((item) => {
                const singular = queueSingularMap[modQueueTab];
                const isApproved =
                  modQueueTab === 'clinics' ? item.isVerified : item.isApproved;
                const title =
                  item.title ||
                  item.name ||
                  item.petName ||
                  item.animalType ||
                  `${singular} item`;
                const subtitle =
                  item.city ||
                  item.location?.city ||
                  item.lastSeenOrFoundLocation?.city ||
                  item.category ||
                  '';

                return (
                  <Card key={item._id} className="border-ink-700/10">
                    <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              item.moderationStatus === 'rejected'
                                ? 'danger'
                                : isApproved
                                ? 'success'
                                : 'accent'
                            }
                          >
                            {item.moderationStatus === 'rejected'
                              ? 'Rejected'
                              : isApproved
                              ? 'Approved'
                              : 'Pending Review'}
                          </Badge>
                          <span className="text-xs font-bold text-ink-700">
                            {subtitle} · {formatDate(item.createdAt)}
                          </span>
                        </div>
                        <p className="font-display text-base font-bold text-ink-900">
                          {title}
                        </p>
                        {item.moderationReason && (
                          <p className="text-xs font-semibold text-danger">
                            Rejection reason: {item.moderationReason}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            handleModerate(singular, item._id, 'approve')
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRejectModal({
                              type: singular,
                              id: item._id,
                              label: title,
                            });
                            setRejectReason('');
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5 text-danger" />
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            setDeleteContentTarget({
                              type: singular,
                              id: item._id,
                              label: title,
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: RESCUE CASE MONITORING (MAP + TABLE) */}
      {activeTab === 'rescues' && (
        <div className="space-y-6">
          <Card className="border-ink-700/10">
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

          <Card className="overflow-hidden border-ink-700/10">
            <CardHeader>
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink-900">
                <MapPin className="h-5 w-5 text-brand-500" />
                Live Rescue Geo-Monitor
              </h2>
            </CardHeader>
            <div className="p-4 pt-0">
              <RescueMap rescues={filteredRescues} heightClass="h-80" zoom={6} showLegend fitToRescues />
            </div>
          </Card>

          <Card className="border-ink-700/10">
            <CardBody className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-ink-700/10 text-ink-700 uppercase">
                    <th className="py-2.5 pr-3">Animal &amp; City</th>
                    <th className="py-2.5 pr-3">Urgency</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Assigned Rescuer</th>
                    <th className="py-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-ink-700/10">
                  {filteredRescues.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-ink-700">
                        No rescue cases match these filters.
                      </td>
                    </tr>
                  )}
                  {filteredRescues.map((r) => (
                    <tr key={r._id}>
                      <td className="py-2.5 pr-3 font-bold text-ink-900">
                        {r.animalType} · {r.location?.city}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          variant={
                            r.urgency === 'critical' || r.urgency === 'high'
                              ? 'danger'
                              : 'accent'
                          }
                        >
                          {r.urgency}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-ink-700">
                        {r.status?.replace(/-/g, ' ')}
                      </td>
                      <td className="py-2.5 pr-3 text-ink-700">
                        {r.assignedRescuer?.name || 'Unassigned'}
                      </td>
                      <td className="py-2.5 text-right">
                        <Link
                          to={`/rescue/${r._id}`}
                          className="font-extrabold text-brand-500 hover:underline"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </div>
      )}

      {/* SECTION 5: DONATION OVERVIEW */}
      {activeTab === 'donations' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="border-ink-700/10">
            <CardHeader>
              <h2 className="font-display text-lg font-bold text-ink-900">
                Top Fundraising Campaigns
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              {(donationsOverview.topCampaigns || []).map((c) => (
                <div key={c._id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <Link
                      to={`/donate/${c._id}`}
                      className="text-ink-900 hover:border-brand-500"
                    >
                      {c.title}
                    </Link>
                    <Badge variant={c.status === 'completed' ? 'success' : 'brand'}>
                      {c.status}
                    </Badge>
                  </div>
                  <ProgressBar
                    value={c.collectedAmount}
                    max={c.targetAmount}
                    label={`${formatCurrency(c.collectedAmount)} / ${formatCurrency(
                      c.targetAmount
                    )} (${c.donorCount} donors)`}
                    size="sm"
                  />
                </div>
              ))}
            </CardBody>
          </Card>

          <Card className="border-ink-700/10">
            <CardHeader>
              <h2 className="font-display text-lg font-bold text-ink-900">
                Recent Simulated Donations
              </h2>
            </CardHeader>
            <CardBody className="space-y-2.5">
              {(donationsOverview.recentDonations || []).map((d) => (
                <div
                  key={d._id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-surface-2/45 p-3 text-xs"
                >
                  <div>
                    <p className="font-extrabold text-ink-900">
                      {d.isAnonymous ? 'Anonymous' : d.donorName} →{' '}
                      {d.campaign?.petName || 'Campaign'}
                    </p>
                    <p className="text-ink-700">
                      {d.receiptNumber} · {formatDate(d.createdAt)}
                    </p>
                  </div>
                  <span className="font-extrabold text-brand-500">
                    {formatCurrency(d.amount)}
                  </span>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      )}

      {/* SECTION 6: CONTENT MODERATION (FLAGGED CONTENT) */}
      {activeTab === 'flags' && (
        <div className="space-y-4">
          {flags.length === 0 ? (
            <EmptyState
              title="No content flags submitted"
              description="User-reported posts will appear here for moderator review."
            />
          ) : (
            flags.map((flag) => (
              <Card key={flag._id} className="border-ink-700/10">
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          flag.status === 'pending'
                            ? 'danger'
                            : flag.status === 'content_removed'
                            ? 'accent'
                            : 'success'
                        }
                      >
                        {flag.status?.replace(/_/g, ' ')}
                      </Badge>
                      <Badge variant="subtle" className="uppercase">
                        {flag.targetType}
                      </Badge>
                      <span className="text-xs font-bold text-brand-500 capitalize">
                        Reason: {flag.reason}
                      </span>
                    </div>
                    <p className="font-display text-base font-bold text-ink-900">
                      {flag.targetTitle || 'Reported item'}
                    </p>
                    <p className="text-xs text-ink-700">
                      Reported by {flag.reporter?.name || 'Member'} (
                      {flag.reporter?.email}) · {formatDate(flag.createdAt)}
                    </p>
                    {flag.details && (
                      <p className="rounded-xl bg-surface-2/50 p-2 text-xs text-ink-900">
                        &ldquo;{flag.details}&rdquo;
                      </p>
                    )}
                  </div>

                  {flag.status === 'pending' && (
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleResolveFlag(flag._id, 'dismiss')}
                      >
                        Dismiss Flag
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          handleResolveFlag(flag._id, 'remove_content')
                        }
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Delete Flagged Content
                      </Button>
                    </div>
                  )}
                </CardBody>
              </Card>
            ))
          )}
        </div>
      )}

      {/* SECTION 7: AUDIT LOG */}
      {activeTab === 'audit' && (
        <Card className="border-ink-700/10">
          <CardHeader>
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink-900">
              <ClipboardList className="h-5 w-5 text-brand-500" />
              Administrator Activity Audit Log
            </h2>
          </CardHeader>
          <CardBody className="space-y-4">
            {logsLoading ? (
              <SkeletonCard />
            ) : logs.length === 0 ? (
              <EmptyState title="No admin audit entries recorded yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-ink-700/10 text-ink-700 uppercase">
                      <th className="py-2.5 pr-3">Action</th>
                      <th className="py-2.5 pr-3">Target</th>
                      <th className="py-2.5 pr-3">Reason / Details</th>
                      <th className="py-2.5 pr-3">Admin</th>
                      <th className="py-2.5">When</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-ink-700/10">
                    {logs.map((log) => (
                      <tr key={log._id}>
                        <td className="py-2.5 pr-3">
                          <Badge variant="subtle">
                            {log.action?.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-ink-900">
                          {log.targetLabel || log.targetType}
                        </td>
                        <td className="py-2.5 pr-3 text-ink-700">
                          {log.reason || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-ink-700">
                          {log.admin?.name || 'Admin'}
                        </td>
                        <td className="py-2.5 text-ink-700">
                          {formatDate(log.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={logsPagination.page}
              totalPages={logsPagination.pages}
              onPageChange={setLogsPage}
            />
          </CardBody>
        </Card>
      )}

      {/* Reject With Reason Modal */}
      <Modal
        isOpen={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        size="md"
        title={`Reject ${rejectModal?.type || 'Submission'}`}
        subtitle={`Provide a clear moderation reason for "${rejectModal?.label}"`}
      >
        <div className="space-y-4">
          <Textarea
            label="Rejection Reason (Required)"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain why this item cannot be approved yet..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRejectModal(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!rejectReason.trim()}
              onClick={() =>
                handleModerate(
                  rejectModal.type,
                  rejectModal.id,
                  'reject',
                  rejectReason
                )
              }
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete User Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={handleDeleteUser}
        title="Delete User Account?"
        message={`Permanently delete ${deleteUserTarget?.name} (${deleteUserTarget?.email})? This action is recorded in the Admin Audit Log.`}
        confirmText="Delete User"
        variant="danger"
      />

      {/* Delete Content Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteContentTarget)}
        onClose={() => setDeleteContentTarget(null)}
        onConfirm={handleDeleteModeratedContent}
        title="Delete Moderated Content?"
        message={`Remove "${deleteContentTarget?.label}" permanently from PawConnect?`}
        confirmText="Delete Content"
        variant="danger"
      />
    </PageTransition>
  );
};

export default AdminDashboardPage;