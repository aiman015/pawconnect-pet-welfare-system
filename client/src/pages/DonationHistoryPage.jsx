import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  HandHeart,
  HeartHandshake,
  Package,
  Printer,
  Repeat,
  ShieldAlert,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  SkeletonCard,
} from '../components/ui';
import { IMAGES } from '../constants/images';
import { resolveMediaUrl } from '../utils/media';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/validators';

const DonationHistoryPage = () => {
  const [donations, setDonations] = useState([]);
  const [summary, setSummary] = useState({
    totalContributed: 0,
    donationCount: 0,
    campaignsSupported: 0,
    monthlyCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/donations/mine');
      setDonations(data.data.donations || []);
      if (data.data.summary) setSummary(data.data.summary);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <PageTransition className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/donate"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-700 hover:text-brand-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Browse Campaigns
          </Link>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink-900">
            My Simulated Donation History
          </h1>
          <p className="text-sm text-ink-700">
            Receipts and impact record of your simulated contributions on
            PawConnect.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="accent">
            <ShieldAlert className="mr-1 h-3.5 w-3.5" />
            Demo Receipts Only
          </Badge>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Statement
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          {
            label: 'Total Contributed',
            value: formatCurrency(summary.totalContributed),
            icon: HandHeart,
            tone: 'text-brand-500/10 text-brand-500',
          },
          {
            label: 'Campaigns Supported',
            value: summary.campaignsSupported,
            icon: HeartHandshake,
            tone: 'success/20 text-brand-800',
          },
          {
            label: 'Total Gifts',
            value: summary.donationCount,
            icon: CheckCircle2,
            tone: 'info/20 text-sky-800',
          },
          {
            label: 'Monthly Pledges',
            value: summary.monthlyCount,
            icon: Repeat,
            tone: 'text-accent-500/25 text-amber-800',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="border-ink-700/10">
              <CardBody className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${kpi.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-extrabold text-ink-900">
                    {kpi.value}
                  </p>
                  <p className="text-xs font-bold text-ink-700">{kpi.label}</p>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      {/* History List */}
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchHistory} />
      ) : donations.length === 0 ? (
        <EmptyState
          title="No donations recorded yet"
          description="Support an urgent stray surgery, vaccination camp, or shelter supplies drive using our simulated demo checkout."
          action={
            <Link to="/donate">
              <Button>Explore Active Campaigns</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {donations.map((don) => (
            <Card key={don._id} className="border-ink-700/10">
              <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                    <SafeImage
                      src={
                        resolveMediaUrl(don.campaign?.photo) || IMAGES.PLACEHOLDER
                      }
                      fallbackSrc={IMAGES.PLACEHOLDER}
                      alt={don.campaign?.petName || 'Campaign'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-ink-700">
                        {don.receiptNumber}
                      </span>
                      <Badge variant="success">Simulated Success</Badge>
                      <Badge variant="subtle">
                        {don.type === 'monthly' ? 'Monthly' : 'One-Time'}
                      </Badge>
                      {don.isAnonymous && (
                        <Badge variant="accent">Anonymous</Badge>
                      )}
                    </div>
                    <Link
                      to={
                        don.campaign?._id
                          ? `/donate/${don.campaign._id}`
                          : '/donate'
                      }
                      className="block font-display text-lg font-bold text-ink-900 hover:text-brand-500"
                    >
                      {don.campaign?.title || 'Rescue Campaign'}
                    </Link>
                    <p className="text-xs text-ink-700">
                      {formatDate(don.createdAt)} • Category:{' '}
                      <span className="capitalize font-semibold">
                        {don.category?.replace(/-/g, ' ')}
                      </span>
                    </p>
                    {don.suppliesItems?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {don.suppliesItems.map((s, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-full bg-surface-2/70 px-2.5 py-0.5 text-[11px] font-bold text-ink-900"
                          >
                            <Package className="h-3 w-3 success" />
                            {s.quantity}× {s.item}
                          </span>
                        ))}
                      </div>
                    )}
                    {don.message && (
                      <p className="text-xs italic text-ink-700">
                        &ldquo;{don.message}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <p className="font-display text-xl font-bold text-brand-500">
                    {formatCurrency(don.amount)}
                  </p>
                  {don.campaign?._id && (
                    <Link to={`/donate/${don.campaign._id}`}>
                      <Button size="sm" variant="outline">
                        View Campaign
                      </Button>
                    </Link>
                  )}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
};

export default DonationHistoryPage;
