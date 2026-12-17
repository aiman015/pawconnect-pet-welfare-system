import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  ExternalLink,
  HeartHandshake,
  PawPrint,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import PageTransition from '../components/common/PageTransition';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Tabs,
} from '../components/ui';
import { formatRelativeTime } from '../utils/formatters';

const TYPE_META = {
  care_overdue: { label: 'Overdue Care', variant: 'danger', icon: AlertTriangle },
  care_upcoming: { label: 'Care Reminder', variant: 'accent', icon: CalendarClock },
  rescue: { label: 'Rescue Alert', variant: 'brand', icon: ShieldAlert },
  lost_found: { label: 'Lost & Found', variant: 'sky', icon: PawPrint },
  adoption: { label: 'Adoption', variant: 'success', icon: Sparkles },
  donation: { label: 'Donation', variant: 'accent', icon: HeartHandshake },
  volunteer: { label: 'Volunteer', variant: 'success', icon: Users },
  system: { label: 'Platform Notice', variant: 'subtle', icon: Bell },
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [filterTab, setFilterTab] = useState('all');

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const filtered = useMemo(() => {
    if (filterTab === 'unread') {
      return notifications.filter((n) => !n.isRead);
    }
    if (filterTab === 'urgent') {
      return notifications.filter(
        (n) => n.severity === 'overdue' || n.type === 'care_overdue'
      );
    }
    return notifications;
  }, [notifications, filterTab]);

  return (
    <PageTransition className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900">
            Notification Center
          </h1>
          <p className="text-sm text-ink-700">
            Live care reminders, rescue updates, lost &amp; found matches,
            adoption reviews, donation receipts, and volunteer milestones.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={unreadCount > 0 ? 'brand' : 'success'}>
            {unreadCount} unread
          </Badge>
          {unreadCount > 0 && (
            <Button size="sm" variant="outline" onClick={markAllAsRead} leftIcon={<CheckCheck className="h-4 w-4" />}>
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      <Tabs
        tabs={[
          { id: 'all', label: `All Alerts (${notifications.length})` },
          { id: 'unread', label: `Unread (${unreadCount})` },
          { id: 'urgent', label: 'Overdue & Urgent' },
        ]}
        activeTab={filterTab}
        onChange={setFilterTab}
      />

      {loading && notifications.length === 0 ? (
        <Card className="p-8 text-center text-sm text-ink-700">
          Loading notifications...
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={
            filterTab === 'unread'
              ? 'All caught up!'
              : 'No notifications in this view'
          }
          description="Updates from your pets, rescue cases, adoptions, donations, and volunteer shifts will appear right here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.system;
            const Icon = meta.icon;
            const isOverdue =
              n.severity === 'overdue' || n.type === 'care_overdue';

            return (
              <Card
                key={n._id}
                className={`border transition-all ${
                  !n.isRead
                    ? isOverdue
                      ? 'border-danger/45 bg-danger-50/45'
                      : 'text-brand-500/30 bg-brand-50/35'
                    : 'border-ink-700/10 bg-surface'
                }`}
              >
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                        isOverdue
                          ? 'bg-danger text-white'
                          : !n.isRead
                          ? 'text-brand-500 text-white'
                          : 'bg-surface-2 text-ink-700'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant} size="sm">
                          {meta.label}
                        </Badge>
                        {!n.isRead && (
                          <Badge variant="brand" size="sm">
                            New
                          </Badge>
                        )}
                        <span className="text-xs text-ink-700">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="font-display text-base font-bold text-ink-900">
                        {n.title}
                      </p>
                      <p className="text-xs text-ink-700">{n.message}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!n.isRead && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markAsRead(n._id)}
                      >
                        Mark Read
                      </Button>
                    )}
                    {n.link && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (!n.isRead) markAsRead(n._id);
                          navigate(n.link);
                        }}
                        rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                      >
                        Open
                      </Button>
                    )}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
};

export default NotificationsPage;

