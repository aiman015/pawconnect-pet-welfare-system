import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

const NotificationContext = createContext(null);
const POLL_INTERVAL_MS = 60000;

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const toastedIdsRef = useRef(new Set());
  const hasLoadedRef = useRef(false);

  const fetchNotifications = useCallback(
    async ({ notifyDue = false } = {}) => {
      if (!isAuthenticated) {
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        hasLoadedRef.current = false;
        return;
      }

      // Show the loading state only for the first request.
      // Background polling should not make the empty state flash every minute.
      if (!hasLoadedRef.current) {
        setLoading(true);
      }

      try {
        const res = await api.get('/notifications');
        const list = res.data?.data?.notifications || [];
        const unread =
          res.data?.data?.unreadCount ??
          list.filter((n) => !n.isRead).length;

        setNotifications(list);
        setUnreadCount(unread);

        if (notifyDue) {
          const freshUrgent = list.filter(
            (n) =>
              !n.isRead &&
              (n.severity === 'overdue' || n.severity === 'upcoming') &&
              !toastedIdsRef.current.has(n._id)
          );

          freshUrgent.slice(0, 2).forEach((item) => {
            toastedIdsRef.current.add(item._id);
            if (item.type === 'rescue') {
              // A new urgent rescue is an alert, not a failure: no red error cross.
              toast(`${item.title} — ${item.message}`, { icon: '🚨', duration: 6000 });
            } else if (item.severity === 'overdue') {
              toast.error(`${item.title} — ${item.message}`, {
                duration: 5000,
              });
            } else {
              toast(`${item.title}: ${item.message}`, {
                icon: '⏰',
                duration: 4500,
              });
            }
          });
        } else {
          // Record initial notifications so initial page load only toasts
          // newly due items or explicit polls.
          list.forEach((n) => {
            if (
              !n.isRead &&
              n.severity === 'overdue' &&
              !toastedIdsRef.current.has(n._id)
            ) {
              toastedIdsRef.current.add(n._id);
            }
          });
        }
      } catch {
        // Silently ignore background polling errors to avoid noisy banners.
      } finally {
        hasLoadedRef.current = true;
        setLoading(false);
      }
    },
    [isAuthenticated]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      hasLoadedRef.current = false;
      toastedIdsRef.current.clear();
      return undefined;
    }

    fetchNotifications({ notifyDue: true });
    const interval = setInterval(() => {
      fetchNotifications({ notifyDue: true });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isAuthenticated, fetchNotifications]);

  const refreshNotifications = useCallback(
    () => fetchNotifications({ notifyDue: false }),
    [fetchNotifications]
  );

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((n) =>
        (n._id || n.id) === id ? { ...n, isRead: true, read: true } : n
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      // Non-critical UI optimism.
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, read: true }))
    );
    setUnreadCount(0);

    try {
      await api.patch('/notifications/read-all');
    } catch {
      // Non-critical UI optimism.
    }
  }, []);

  const overdueCount = useMemo(
    () =>
      notifications.filter(
        (n) =>
          !n.isRead &&
          (n.severity === 'overdue' || n.type === 'care_overdue')
      ).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      overdueCount,
      loading,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [
      notifications,
      unreadCount,
      overdueCount,
      loading,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside NotificationProvider');
  }
  return ctx;
};
