import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldAlert } from 'lucide-react';
import api from '../../api/axios';
import usePolling from '../../hooks/usePolling';
import { Badge, Button, Card, CardBody, CardHeader, ConfirmDialog } from '../ui';
import { formatDate } from '../../utils/formatters';
import { getFriendlyErrorMessage } from '../../utils/validators';

/**
 * Reports other members raised about the user's own listings/posts.
 * Dismissing keeps the report on record and tells the reporter; removing the
 * content resolves every report on it and tells every reporter.
 * Renders nothing when there are no reports.
 */
const ReportsAboutMyContentCard = ({ className = '', onChanged }) => {
  const [flags, setFlags] = useState([]);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/flags/received');
      setFlags(res.data?.data?.flags || []);
    } catch {
      /* ignore background errors */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  usePolling(load, 45000);

  const review = async (flag, action) => {
    setBusy(true);
    try {
      await api.patch(`/flags/${flag._id}/review`, { action });
      toast.success(
        action === 'dismiss'
          ? 'Report dismissed. The reporter has been notified.'
          : 'Content removed. Reporters have been notified.'
      );
      setRemoving(null);
      await load();
      onChanged?.();
    } catch (error) {
      toast.error(getFriendlyErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (flags.length === 0) return null;
  const pending = flags.filter((f) => f.status === 'pending');

  return (
    <Card className={className}>
      <CardHeader>
        <h2 className="font-display text-xl font-bold">Reports About Your Content</h2>
        <ShieldAlert className="h-5 w-5 text-warmth-500" />
      </CardHeader>
      <CardBody className="space-y-2.5">
        <p className="text-xs text-ink-500">
          {pending.length} awaiting your review. Reporters are told what you decide.
        </p>
        {flags.slice(0, 6).map((flag) => (
          <div key={flag._id} className="rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-ink-900">{flag.targetTitle}</p>
                <p className="text-[11px] capitalize text-ink-500">
                  {flag.reason} · {formatDate(flag.createdAt)}
                </p>
                {flag.details && <p className="mt-1 text-[11px] text-ink-700">“{flag.details}”</p>}
              </div>
              <Badge variant={flag.status === 'pending' ? 'upcoming' : 'default'} size="sm" className="capitalize">
                {flag.status.replace('_', ' ')}
              </Badge>
            </div>
            {flag.status === 'pending' && (
              <div className="mt-2 flex gap-2">
                <Button size="xs" variant="outline" disabled={busy} onClick={() => review(flag, 'dismiss')}>
                  Dismiss report
                </Button>
                <Button size="xs" variant="ghost" className="text-danger" disabled={busy} onClick={() => setRemoving(flag)}>
                  Remove my content
                </Button>
              </div>
            )}
          </div>
        ))}
      </CardBody>

      <ConfirmDialog
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => review(removing, 'remove_content')}
        loading={busy}
        title="Remove this content?"
        message={`"${removing?.targetTitle || 'This item'}" will be permanently removed and everyone who reported it will be notified.`}
        confirmLabel="Remove content"
      />
    </Card>
  );
};

export default ReportsAboutMyContentCard;
