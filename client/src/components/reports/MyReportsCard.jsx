import { useCallback, useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import api from '../../api/axios';
import usePolling from '../../hooks/usePolling';
import { Badge, Card, CardBody, CardHeader } from '../ui';
import { formatDate } from '../../utils/formatters';

const STATUS_META = {
  pending: { label: 'Under review', variant: 'upcoming' },
  dismissed: { label: 'Reviewed – dismissed', variant: 'default' },
  content_removed: { label: 'Action taken – content removed', variant: 'success' },
};

/**
 * The reports this user has submitted and what happened to each one.
 * A dismissed report stays here with the reviewer's note instead of vanishing.
 */
const MyReportsCard = ({ className = '' }) => {
  const [flags, setFlags] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/flags/mine');
      setFlags(res.data?.data?.flags || []);
    } catch {
      /* keep previous list */
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  usePolling(load, 30000);

  return (
    <Card className={className}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">My Reports</h2>
        <Flag className="h-5 w-5 text-warmth-500" />
      </CardHeader>
      <CardBody className="space-y-2.5">
        {loaded && flags.length === 0 ? (
          <p className="text-xs text-ink-500">
            You haven&apos;t reported anything. If a listing looks wrong, use{' '}
            <strong>Report Content</strong> on its page and the outcome will appear here.
          </p>
        ) : (
          flags.slice(0, 8).map((flag) => {
            const meta = STATUS_META[flag.status] || STATUS_META.pending;
            return (
              <div key={flag._id} className="rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-ink-900">
                      {flag.targetTitle || 'Reported item'}
                    </p>
                    <p className="text-[11px] capitalize text-ink-500">
                      {flag.targetType} · {flag.reason} · {formatDate(flag.createdAt)}
                    </p>
                  </div>
                  <Badge variant={meta.variant} size="sm">
                    {meta.label}
                  </Badge>
                </div>
                {flag.status !== 'pending' && flag.reviewNote && (
                  <p className="mt-1.5 text-[11px] text-ink-700">
                    <strong>Reviewer note:</strong> {flag.reviewNote}
                  </p>
                )}
              </div>
            );
          })
        )}
      </CardBody>
    </Card>
  );
};

export default MyReportsCard;
