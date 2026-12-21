import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatRelativeTime } from '../../utils/formatters';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function NotificationCenterPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const res = await notificationService.getNotifications({ limit: 50 });
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleReadAndNavigate = async (n) => {
    if (!n.isRead) {
      await notificationService.markAsRead(n._id);
    }
    if (n.link) navigate(n.link);
    else load();
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading notification center..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Notification Center</h1>
          <p className="text-sm text-zinc-400">{unreadCount} unread notification(s)</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={handleMarkAll} className="btn-secondary">
            Mark All as Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No Notifications Yet"
          description="Updates on applications, teams, milestones, and reviews will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`card-surface flex items-start justify-between gap-4 p-4 ${
                !n.isRead ? 'border-l-4 border-l-blue-500 bg-blue-950/20' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => handleReadAndNavigate(n)}
                className="flex-1 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{n.title}</span>
                  {!n.isRead && (
                    <span className="bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">
                      New
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-zinc-300">{n.message}</p>
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  {formatRelativeTime(n.createdAt)}
                </p>
              </button>

              <div className="flex items-center gap-2">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={async () => {
                      await notificationService.markAsRead(n._id);
                      load();
                    }}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(n._id)}
                  className="btn-danger px-2.5 py-1 text-xs"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
