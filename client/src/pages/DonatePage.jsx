import { useCallback, useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  HandHeart,
  HeartHandshake,
  History,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  ProgressBar,
  Select,
  SkeletonCard,
  Tabs,
} from '../components/ui';
import DonateModal from '../components/donate/DonateModal';
import CampaignFormModal from '../components/donate/CampaignFormModal';
import { IMAGES } from '../constants/images';
import { resolveMediaUrl } from '../utils/media';
import { formatCurrency, formatDate, isCampaignPastDeadline } from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/validators';

const CATEGORY_TABS = [
  { value: 'all', label: 'All Causes' },
  { value: 'emergency-rescue', label: 'Emergency Rescue' },
  { value: 'surgery', label: 'Surgery' },
  { value: 'medicine', label: 'Medicine' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'supplies', label: 'Supplies & Food' },
  { value: 'monthly-sponsorship', label: 'Monthly Sponsorship' },
];

const SORT_OPTIONS = [
  { value: 'urgency', label: 'Most Urgent Deadline' },
  { value: 'progress', label: 'Closest to Goal' },
  { value: 'newest', label: 'Newest Campaigns' },
];

const STATUS_BADGE = {
  active: { label: 'Active Fundraiser', variant: 'brand' },
  completed: { label: 'Goal Reached', variant: 'success' },
  closed: { label: 'Closed', variant: 'subtle' },
  expired: { label: 'Deadline passed', variant: 'subtle' },
};

const DonatePage = () => {
  const { user, isAuthenticated } = useAuth();
  const canCreateCampaign = ['shelter', 'rescuer', 'admin'].includes(
    user?.role
  );

  const [campaigns, setCampaigns] = useState([]);
  const [summary, setSummary] = useState({
    totalRaised: 0,
    totalDonors: 0,
    activeCount: 0,
    completedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ?category=monthly-sponsorship (the "Sponsored Pets" link) opens on that cause.
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategory = searchParams.get('category');
  const validCategory = (c) => CATEGORY_TABS.some((t) => t.value === c);
  const [categoryFilter, setCategoryFilterState] = useState(validCategory(urlCategory) ? urlCategory : 'all');
  useEffect(() => {
    setCategoryFilterState(validCategory(urlCategory) ? urlCategory : 'all');
  }, [urlCategory]);
  const setCategoryFilter = (value) => {
    setCategoryFilterState(value);
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete('category');
    else next.set('category', value);
    setSearchParams(next, { replace: true });
  };
  const [statusTab, setStatusTab] = useState('all');
  const [sortBy, setSortBy] = useState('urgency');
  const [search, setSearch] = useState('');

  const [donateTarget, setDonateTarget] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/campaigns', {
        params: {
          category: categoryFilter,
          status: statusTab,
          sort: sortBy,
          search: search.trim() || undefined,
          limit: 24,
        },
      });
      setCampaigns(data.data.campaigns || []);
      if (data.data.summary) setSummary(data.data.summary);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusTab, sortBy, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCampaigns();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchCampaigns]);

  const handleDonationSuccess = (updatedCampaign) => {
    if (!updatedCampaign) return;
    setCampaigns((prev) =>
      prev.map((c) => (c._id === updatedCampaign._id ? { ...c, ...updatedCampaign } : c))
    );
    fetchCampaigns();
  };

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Cozy Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-ink-700/10 bg-gradient-to-br from-surface-2/85 via-ivory to-warmth-50/70 p-6 sm:p-8 shadow-soft-sm">
        {/* photo */}
        <img
          src={IMAGES.DONATION}
          alt=""
          aria-hidden="true"
          draggable="false"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] object-cover md:block"
          style={{ objectPosition: '50% 45%', maskImage: 'linear-gradient(90deg, transparent 0%, #000 55%)', WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 55%)' }}
        />

        <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">
                <HeartHandshake className="mr-1 h-3.5 w-3.5" />
                Donation & Sponsorship
              </Badge>
              <Badge variant="accent">
                <ShieldAlert className="mr-1 h-3.5 w-3.5" />
                Simulated Payment Demo (No Real Charges)
              </Badge>
            </div>
            <h1 className="font-display text-3xl font-bold text-ink-900 sm:text-4xl">
              Fund Urgent Rescues, Surgeries & Warm Shelter Supplies
            </h1>
            <p className="max-w-2xl text-sm text-ink-700 sm:text-base">
              Every simulated contribution on PawConnect tracks live campaign
              progress, syncs with linked stray rescue cases, and generates a
              printable demo receipt for your records.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {canCreateCampaign && (
                <Button onClick={() => setCreateModalOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
                  Launch Fundraising Campaign
                </Button>
              )}
              {isAuthenticated && (
                <Link to="/donations/history">
                  <Button variant="outline" leftIcon={<History className="h-4 w-4" />}>
                    My Donation History
                  </Button>
                </Link>
              )}
              <Link to="/rescue">
                <Button variant="ghost" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View Rescue Map
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: 'Total Raised (Demo)',
                  value: formatCurrency(summary.totalRaised),
                  icon: HandHeart,
                  tone: 'bg-brand-500/10 text-brand-500',
                },
                {
                  label: 'Supporters',
                  value: summary.totalDonors,
                  icon: Users,
                  tone: 'bg-info/15 text-info',
                },
                {
                  label: 'Active Campaigns',
                  value: summary.activeCount,
                  icon: Sparkles,
                  tone: 'bg-accent-500/20 text-accent-600',
                },
                {
                  label: 'Goals Completed',
                  value: summary.completedCount,
                  icon: CheckCircle2,
                  tone: 'bg-success/15 text-success',
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-ink-700/10 bg-surface/90 p-3.5 shadow-xs backdrop-blur-sm"
                  >
                    <div
                      className={`mb-2 inline-flex h-8 w-8 items-center justify-center rounded-xl ${stat.tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="text-lg font-extrabold text-ink-900">
                      {stat.value}
                    </p>
                    <p className="text-[11px] font-bold text-ink-700">
                      {stat.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Controls */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Tabs
            tabs={[
              { id: 'all', label: 'All Campaigns' },
              { id: 'active', label: 'Active' },
              { id: 'completed', label: 'Completed' },
            ]}
            activeTab={statusTab}
            onChange={setStatusTab}
          />

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pet, story, treatment..."
                className="w-full rounded-xl border border-ink-700/15 bg-surface py-2.5 pl-10 pr-3 text-xs font-semibold text-ink-900 placeholder:text-ink-700/60 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="w-full sm:w-56">
              <Select
                options={SORT_OPTIONS}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((cat) => {
            const active = categoryFilter === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategoryFilter(cat.value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? 'border-brand-500 bg-brand-500 text-white shadow-xs'
                    : 'border-ink-700/15 bg-surface text-ink-700 hover:bg-brand-500/40 hover:text-ink-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Campaign Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCampaigns} />
      ) : campaigns.length === 0 ? (
        <EmptyState
          title="No matching fundraising campaigns"
          description="Try clearing your category filter or search terms to view all active pet rescue fundraisers."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setCategoryFilter('all');
                setStatusTab('all');
                setSearch('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((camp, idx) => {
            const remaining = Math.max(
              0,
              (camp.targetAmount || 0) - (camp.collectedAmount || 0)
            );
            const expired = camp.status === 'active' && isCampaignPastDeadline(camp);
            const statusCfg = expired
              ? STATUS_BADGE.expired
              : STATUS_BADGE[camp.status] || STATUS_BADGE.active;
            const canDonate = camp.status === 'active' && !expired;

            return (
              <motion.div
                key={camp._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <Card className="flex h-full flex-col overflow-hidden border-ink-700/10 hover:shadow-soft-md transition-shadow">
                  <div className="relative h-48 w-full overflow-hidden bg-surface-2">
                    <SafeImage
                      src={resolveMediaUrl(camp.photo) || IMAGES.PLACEHOLDER}
                      fallbackSrc={IMAGES.PLACEHOLDER}
                      alt={camp.petName}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <Badge variant={statusCfg.variant}>
                        {statusCfg.label}
                      </Badge>
                      <Badge variant="subtle" className="capitalize">
                        {camp.category?.replace(/-/g, ' ')}
                      </Badge>
                    </div>
                  </div>

                  <CardBody className="flex flex-1 flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-ink-700">
                        <span className="font-extrabold text-brand-500">
                          For {camp.petName}
                        </span>
                        {camp.deadline && (
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="h-3.5 w-3.5" />
                            {formatDate(camp.deadline)}
                          </span>
                        )}
                      </div>

                      <Link
                        to={`/donate/${camp._id}`}
                        className="block font-display text-lg font-bold text-ink-900 hover:bg-brand-500 transition-colors line-clamp-2"
                      >
                        {camp.title}
                      </Link>

                      <p className="text-xs leading-relaxed text-ink-700 line-clamp-3">
                        {camp.story}
                      </p>

                      <div className="rounded-xl border border-accent-500/35 bg-accent-50/75 p-2.5 text-xs">
                        <span className="font-extrabold text-ink-900">
                          Needed:{' '}
                        </span>
                        <span className="text-ink-700">
                          {camp.treatmentRequired}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 pt-1">
                      <ProgressBar
                        value={camp.collectedAmount}
                        max={camp.targetAmount}
                        label={`${formatCurrency(
                          camp.collectedAmount
                        )} raised of ${formatCurrency(camp.targetAmount)}`}
                        variant={
                          camp.status === 'completed' ? 'success' : 'brand'
                        }
                      />

                      <div className="flex items-center justify-between text-xs font-bold text-ink-700">
                        <span>{camp.donorCount || 0} supporters</span>
                        <span>
                          {remaining > 0
                            ? `${formatCurrency(remaining)} remaining`
                            : '100% funded!'}
                        </span>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <Button
                          className="flex-1"
                          disabled={!canDonate}
                          variant={canDonate ? 'primary' : 'outline'}
                          onClick={() => setDonateTarget(camp)}
                          leftIcon={<HeartHandshake className="h-4 w-4" />}
                        >
                          {canDonate
                            ? 'Donate Now'
                            : camp.status === 'completed'
                            ? 'Goal Reached'
                            : expired
                            ? 'Deadline passed'
                            : 'Closed'}
                        </Button>
                        <Link to={`/donate/${camp._id}`}>
                          <Button variant="outline">Details</Button>
                        </Link>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <DonateModal
        isOpen={Boolean(donateTarget)}
        onClose={() => setDonateTarget(null)}
        campaign={donateTarget}
        onSuccess={handleDonationSuccess}
      />

      <CampaignFormModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => fetchCampaigns()}
      />
    </PageTransition>
  );
};

export default DonatePage;
