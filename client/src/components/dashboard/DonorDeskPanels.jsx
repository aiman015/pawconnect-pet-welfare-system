// Donor / Sponsor dashboard panels: campaigns that still need help (with a
// quick Donate button), recent receipts and an impact breakdown.
// Same photo + animation style as the Rescue, Vet and Shelter desks.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarClock, HeartHandshake, Receipt, Repeat, Trophy } from 'lucide-react';
import { Button, Card, CardBody, CardHeader, EmptyState } from '../ui';
import SafeImage from '../common/SafeImage';
import { IMAGES } from '../../constants/images';
import { formatCurrency, formatDate, isCampaignPastDeadline } from '../../utils/formatters';
import { resolveMediaUrl } from '../../utils/media';

const rise = (i = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay: Math.min(i, 8) * 0.05, ease: 'easeOut' },
});

export const CATEGORY_LABEL = {
  'emergency-rescue': 'Emergency rescue',
  surgery: 'Surgery',
  medicine: 'Medicine',
  vaccination: 'Vaccination',
  supplies: 'Supplies & food',
  'monthly-sponsorship': 'Monthly sponsorship',
};
const categoryLabel = (c) => CATEGORY_LABEL[c] || String(c || 'Other').replace(/-/g, ' ');

const campaignPhoto = (c) => resolveMediaUrl(c?.photo) || IMAGES.DONATION;

const daysLeft = (deadline) => {
  if (!deadline) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((new Date(deadline) - today) / 86400000);
};

/* ---------------- Campaigns that still need help ---------------- */
export const DonorCampaignsPanel = ({ campaigns = [], myDonations = [], onDonate, className = '' }) => {
  const [tab, setTab] = useState('urgent');
  const myTotals = useMemo(() => {
    const map = {};
    myDonations.forEach((d) => {
      const id = d.campaign?._id || d.campaign;
      if (id) map[id] = (map[id] || 0) + (Number(d.amount) || 0);
    });
    return map;
  }, [myDonations]);

  // Only campaigns that can still take money: active and not past their deadline.
  const open = campaigns.filter((c) => c.status === 'active' && !isCampaignPastDeadline(c));
  const lists = {
    urgent: [...open].sort((a, b) => (daysLeft(a.deadline) ?? 9999) - (daysLeft(b.deadline) ?? 9999)),
    close: [...open].sort(
      (a, b) => (b.collectedAmount || 0) / (b.targetAmount || 1) - (a.collectedAmount || 0) / (a.targetAmount || 1)
    ),
    mine: open.filter((c) => myTotals[c._id]),
  };
  const tabs = [
    { key: 'urgent', label: 'Ending soon', count: lists.urgent.length },
    { key: 'close', label: 'Almost funded', count: lists.close.length },
    { key: 'mine', label: 'I supported', count: lists.mine.length },
  ];
  const list = lists[tab];

  return (
    <Card className={`flex min-w-0 flex-col ${className}`}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Campaigns That Need You</h2>
        <Link to="/donate" className="shrink-0"><Button size="xs" variant="outline" className="whitespace-nowrap">View all</Button></Link>
      </CardHeader>
      <CardBody className="flex flex-1 flex-col gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-surface-2/60 p-1">
          {tabs.map((t) => {
            const on = t.key === tab;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`relative rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${on ? 'text-white' : 'text-ink-700 hover:text-ink-900'}`}
              >
                {on && (
                  <motion.span
                    layoutId="donor-tab-pill"
                    className="absolute inset-0 rounded-lg bg-brand-500"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">
                  {t.label}
                  <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${on ? 'bg-white/20' : 'bg-surface'}`}>{t.count}</span>
                </span>
              </button>
            );
          })}
        </div>

        {list.length === 0 ? (
          <EmptyState
            illustration="campaigns"
            title={tab === 'mine' ? 'None of your campaigns are open right now' : 'No open campaigns right now'}
            description="New treatment and supplies campaigns appear here as soon as they start."
          />
        ) : (
          <div className="space-y-3">
            {list.slice(0, 4).map((c, i) => {
              const pct = c.targetAmount ? Math.min(100, Math.round(((c.collectedAmount || 0) / c.targetAmount) * 100)) : 0;
              const left = daysLeft(c.deadline);
              const urgent = left !== null && left <= 3;
              const mine = myTotals[c._id];
              return (
                <motion.div
                  key={`${tab}-${c._id}`}
                  {...rise(i)}
                  className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 shadow-sm transition-shadow hover:shadow-soft-lg sm:flex-row"
                >
                  <Link to={`/donate/${c._id}`} className="relative h-36 shrink-0 overflow-hidden rounded-xl sm:h-auto sm:w-32">
                    <div className="absolute inset-0">
                      <SafeImage
                        src={campaignPhoto(c)}
                        alt=""
                        wrapperClassName="h-full w-full"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-brand-700">
                      {categoryLabel(c.category)}
                    </span>
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link to={`/donate/${c._id}`} className="line-clamp-2 font-display text-base font-bold text-ink-900 hover:text-brand-700">
                      {c.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                      {left !== null && (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold ${urgent ? 'bg-danger-50 text-danger' : 'bg-surface-2 text-ink-700'}`}>
                          <CalendarClock className="h-3 w-3" />
                          {left === 0 ? 'Ends today' : `${left} day${left === 1 ? '' : 's'} left`}
                        </span>
                      )}
                      {mine && (
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 font-extrabold text-brand-700">
                          You gave {formatCurrency(mine)}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-ink-500">
                      <span className="font-bold text-ink-900">{formatCurrency(c.collectedAmount)}</span> of {formatCurrency(c.targetAmount)}
                      {' · '}
                      {formatCurrency(Math.max(0, (c.targetAmount || 0) - (c.collectedAmount || 0)))} to go
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                        <motion.div
                          className="h-full rounded-full bg-brand-500"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.7, delay: i * 0.05 }}
                        />
                      </div>
                      <span className="text-[11px] font-extrabold text-brand-700">{pct}%</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button size="xs" onClick={() => onDonate?.(c)} leftIcon={<HeartHandshake className="h-3.5 w-3.5" />}>
                        Donate
                      </Button>
                      <Link to={`/donate/${c._id}`}>
                        <Button size="xs" variant="outline">Details</Button>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Fills the panel down to the receipts column */}
        <Link
          to="/donate"
          className="group relative mt-auto block h-28 overflow-hidden rounded-2xl"
        >
          <div className="absolute inset-0">
            <SafeImage src={IMAGES.SHELTER_VOLUNTEER} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-brand-900/90 via-brand-900/60 to-transparent" />
          <div className="absolute inset-0 flex items-center justify-between gap-3 p-4 text-white">
            <div>
              <p className="font-display text-lg font-bold text-white">Not sure where to give?</p>
              <p className="text-xs text-white/80">Browse every open treatment, supplies and sponsorship campaign.</p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 transition group-hover:translate-x-1">
              <ArrowRight className="h-5 w-5" />
            </span>
          </div>
        </Link>
      </CardBody>
    </Card>
  );
};

/* ---------------- Receipts + impact ---------------- */
export const DonorReceiptsPanel = ({ donations = [], summary = {}, className = '' }) => {
  const byCategory = useMemo(() => {
    const map = {};
    donations.forEach((d) => {
      const key = d.campaign?.category || d.category || 'other';
      map[key] = (map[key] || 0) + (Number(d.amount) || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [donations]);
  const total = Number(summary.totalContributed) || byCategory.reduce((s, [, v]) => s + v, 0);
  const funded = new Set(
    donations
      .filter((d) => d.campaign?.status === 'completed')
      .map((d) => d.campaign?._id)
  ).size;

  return (
    <div className={`flex min-w-0 flex-col gap-6 ${className}`}>
      <Card className="min-w-0">
        <CardHeader>
          <h2 className="font-display text-xl font-bold">Recent Receipts</h2>
          <Link to="/donations/history" className="shrink-0"><Button size="xs" variant="outline" className="whitespace-nowrap">All receipts</Button></Link>
        </CardHeader>
        <CardBody className="space-y-2.5">
          {donations.length === 0 ? (
            <EmptyState illustration="campaigns" title="No donations yet" description="Support your first treatment or supplies campaign." />
          ) : (
            donations.slice(0, 4).map((d, i) => (
              <motion.div key={d._id} {...rise(i)}>
                <Link
                  to={d.campaign?._id ? `/donate/${d.campaign._id}` : '/donations/history'}
                  className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 transition hover:border-brand-300 hover:shadow-sm"
                >
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                    <SafeImage src={campaignPhoto(d.campaign)} alt="" wrapperClassName="h-full w-full" className="h-full w-full object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink-900">{d.campaign?.title || 'Campaign'}</span>
                    <span className="flex items-center gap-1 truncate text-[11px] text-ink-500">
                      <Receipt className="h-3 w-3 shrink-0" /> {d.receiptNumber} · {formatDate(d.createdAt)}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="text-sm font-extrabold text-brand-700">{formatCurrency(d.amount)}</span>
                    {d.type === 'monthly' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-ink-500">
                        <Repeat className="h-3 w-3" /> monthly
                      </span>
                    )}
                  </span>
                </Link>
              </motion.div>
            ))
          )}
        </CardBody>
      </Card>

      <Card className="min-w-0 flex-1">
        <CardHeader>
          <h2 className="font-display text-xl font-bold">Your Impact</h2>
          <Trophy className="h-5 w-5 text-accent-500" />
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-3.5 text-white">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/75">Given in total</p>
              <p className="mt-0.5 font-display text-xl font-bold text-white">{formatCurrency(total)}</p>
            </div>
            <div className="rounded-2xl bg-surface-2/60 p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-ink-500">Goals reached</p>
              <p className="mt-0.5 font-display text-xl font-bold text-ink-900">
                {funded} <span className="text-xs font-semibold text-ink-500">of {summary.campaignsSupported || 0}</span>
              </p>
            </div>
          </div>
          {byCategory.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">Where your money went</p>
              {byCategory.slice(0, 5).map(([cat, amount], i) => (
                <div key={cat}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-ink-900">{categoryLabel(cat)}</span>
                    <span className="text-ink-500">{formatCurrency(amount)}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <motion.div
                      className="h-full rounded-full bg-brand-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${total ? (amount / total) * 100 : 0}%` }}
                      transition={{ duration: 0.7, delay: i * 0.06 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link to="/donate?category=monthly-sponsorship" className="flex items-center justify-between rounded-2xl border border-dashed border-line px-3.5 py-3 text-xs font-bold text-ink-700 transition hover:border-brand-400 hover:text-brand-700">
            <span className="flex items-center gap-2"><Repeat className="h-4 w-4" /> Sponsor a pet every month</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardBody>
      </Card>
    </div>
  );
};
