import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  MapPin,
  Package,
  ShieldAlert,
  Users,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import ReportContentButton from '../components/common/ReportContentButton';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ErrorState,
  ProgressBar,
  SkeletonCard,
} from '../components/ui';
import DonateModal from '../components/donate/DonateModal';
import { IMAGES } from '../constants/images';
import { resolveMediaUrl } from '../utils/media';
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  isCampaignPastDeadline,
} from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/validators';

const CampaignDetailPage = () => {
  const { id } = useParams();
  const [campaign, setCampaign] = useState(null);
  const [supporters, setSupporters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [donateOpen, setDonateOpen] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/campaigns/${id}`);
      setCampaign(data.data.campaign);
      setSupporters(data.data.recentSupporters || []);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorState
          message={error || 'Campaign not found'}
          onRetry={fetchDetail}
        />
      </div>
    );
  }

  const remaining = Math.max(
    0,
    (campaign.targetAmount || 0) - (campaign.collectedAmount || 0)
  );
  const expired = campaign.status === 'active' && isCampaignPastDeadline(campaign);
  const canDonate = campaign.status === 'active' && !expired;

  return (
    <PageTransition className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/donate"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-700 hover:bg-brand-500 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Campaigns
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ReportContentButton
            targetType="campaign"
            ownerId={campaign.createdBy}
            targetId={campaign._id}
            targetTitle={campaign.title}
          />
          <Badge variant="accent">
            <ShieldAlert className="mr-1 h-3.5 w-3.5" />
            Simulated Payment Demo
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Story & Linked Rescue */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="overflow-hidden border-ink-700/10">
            <div className="relative h-72 w-full bg-surface-2 sm:h-88">
              <SafeImage
                src={resolveMediaUrl(campaign.photo) || IMAGES.PLACEHOLDER}
                fallbackSrc={IMAGES.PLACEHOLDER}
                alt={campaign.petName}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge
                  variant={campaign.status === 'completed' ? 'success' : 'brand'}
                >
                  {campaign.status === 'completed'
                    ? 'Goal Reached'
                    : campaign.status === 'closed'
                    ? 'Closed'
                    : 'Active Campaign'}
                </Badge>
                <Badge variant="subtle" className="capitalize">
                  {campaign.category?.replace(/-/g, ' ')}
                </Badge>
              </div>
            </div>

            <CardBody className="space-y-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand-500">
                  Campaign For {campaign.petName}
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
                  {campaign.title}
                </h1>
              </div>

              {campaign.createdBy && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-2/60 px-4 py-3 text-xs text-ink-700">
                  <span className="font-bold text-ink-900">
                    Organized by {campaign.createdBy.name}
                  </span>
                  <Badge variant="subtle" className="capitalize">
                    {campaign.createdBy.role}
                  </Badge>
                  {campaign.createdBy.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {campaign.createdBy.city}
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <h2 className="font-display text-lg font-bold text-ink-900">
                  Rescue Story
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">
                  {campaign.story}
                </p>
              </div>

              <div className="rounded-2xl border border-accent-500/40 bg-accent-50/75 p-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  Treatment & Supply Breakdown
                </h3>
                <p className="mt-1 text-sm text-ink-700">
                  {campaign.treatmentRequired}
                </p>
              </div>

              {campaign.linkedRescueCase && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/35 bg-success-50/70 p-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-brand-800">
                      Linked Field Rescue Case
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-ink-900">
                      {campaign.linkedRescueCase.animalType} •{' '}
                      {campaign.linkedRescueCase.location?.city || 'Islamabad'}{' '}
                      ({campaign.linkedRescueCase.status?.replace(/-/g, ' ')})
                    </p>
                  </div>
                  <Link to={`/rescue/${campaign.linkedRescueCase._id}`}>
                    <Button size="sm" variant="outline" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                      View Rescue Timeline
                    </Button>
                  </Link>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Right: Funding Progress + Supporters Feed */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-ink-700/10">
            <CardBody className="space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink-700">
                  Simulated Raised So Far
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold text-ink-900">
                    {formatCurrency(campaign.collectedAmount)}
                  </span>
                  <span className="text-sm text-ink-700">
                    of {formatCurrency(campaign.targetAmount)}
                  </span>
                </div>
              </div>

              <ProgressBar
                value={campaign.collectedAmount}
                max={campaign.targetAmount}
                variant={campaign.status === 'completed' ? 'success' : 'brand'}
                size="lg"
              />

              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface-2/55 p-3 text-center">
                <div>
                  <p className="text-sm font-extrabold text-ink-900">
                    {campaign.donorCount || 0}
                  </p>
                  <p className="text-[11px] text-ink-700">Supporters</p>
                </div>
                <div>
                  <p className="text-sm font-extrabold text-ink-900">
                    {formatCurrency(remaining)}
                  </p>
                  <p className="text-[11px] text-ink-700">Remaining</p>
                </div>
                <div>
                  <p className="text-sm font-extrabold text-ink-900">
                    {campaign.deadline ? formatDate(campaign.deadline) : 'Open'}
                  </p>
                  <p className="text-[11px] text-ink-700">Deadline</p>
                </div>
              </div>

              {canDonate ? (
                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => setDonateOpen(true)}
                  leftIcon={<HeartHandshake className="h-5 w-5" />}
                >
                  Donate / Sponsor (Demo)
                </Button>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-2xl bg-success-50 py-3 text-sm font-bold text-brand-800">
                  <CheckCircle2 className="h-5 w-5" />
                  {campaign.status === 'completed'
                    ? 'Campaign Fully Funded — Thank You!'
                    : expired
                    ? 'The deadline has passed, so this campaign is closed'
                    : 'This campaign is closed'}
                </div>
              )}

              {campaign.deadline && (
                <p className="flex items-center justify-center gap-1.5 text-xs text-ink-700">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Target completion date: {formatDate(campaign.deadline)}
                </p>
              )}
            </CardBody>
          </Card>

          {/* Recent Supporters Feed */}
          <Card className="border-ink-700/10">
            <CardBody className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink-900">
                  <Users className="h-5 w-5 text-brand-500" />
                  Recent Supporters
                </h2>
                <span className="text-xs font-bold text-ink-700">
                  {supporters.length} shown
                </span>
              </div>

              {supporters.length === 0 ? (
                <p className="rounded-2xl bg-surface-2/40 p-4 text-center text-xs text-ink-700">
                  Be the first kind supporter to contribute to {campaign.petName}!
                </p>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {supporters.map((sup) => (
                    <div
                      key={sup._id}
                      className="rounded-2xl border border-ink-700/10 bg-ivory/70 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-ink-900">
                          {sup.isAnonymous
                            ? 'Anonymous Supporter'
                            : sup.donorName}
                        </span>
                        <span className="text-sm font-extrabold text-brand-500">
                          {formatCurrency(sup.amount)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-700">
                        <Badge variant="subtle">
                          {sup.type === 'monthly' ? 'Monthly' : 'One-Time'}
                        </Badge>
                        <span>{formatRelativeTime(sup.createdAt)}</span>
                      </div>
                      {sup.suppliesItems?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {sup.suppliesItems.map((item, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-800"
                            >
                              <Package className="h-3 w-3" />
                              {item.quantity}× {item.item}
                            </span>
                          ))}
                        </div>
                      )}
                      {sup.message && (
                        <p className="text-xs italic text-ink-700">
                          &ldquo;{sup.message}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <DonateModal
        isOpen={donateOpen}
        onClose={() => setDonateOpen(false)}
        campaign={campaign}
        onSuccess={() => fetchDetail()}
      />
    </PageTransition>
  );
};

export default CampaignDetailPage;
