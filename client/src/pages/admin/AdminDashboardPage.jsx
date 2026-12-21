import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatRelativeTime } from '../../utils/formatters';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    adminService
      .getOverview()
      .then((res) => setOverview(res.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading admin overview..." />;

  const stats = overview?.stats || {};
  const logs = overview?.recentLogs || [];

  const cards = [
    { label: 'Total Students', value: stats.totalStudents || 0, to: '/admin/users', accent: 'text-blue-400' },
    { label: 'Total Organizations', value: stats.totalOrganizations || 0, to: '/admin/organizations', accent: 'text-emerald-400' },
    { label: 'Verified Organizations', value: stats.verifiedOrganizations || 0, to: '/admin/organizations', accent: 'text-blue-400' },
    { label: 'Total Projects', value: stats.totalProjects || 0, to: '/admin/projects', accent: 'text-emerald-400' },
    { label: 'Active Projects', value: stats.activeProjects || 0, to: '/admin/projects', accent: 'text-blue-400' },
    { label: 'Completed Projects', value: stats.completedProjects || 0, to: '/admin/projects', accent: 'text-emerald-400' },
    { label: 'Pending Applications', value: stats.pendingApplications || 0, to: '/admin/analytics', accent: 'text-blue-400' },
    { label: 'Reported Content', value: stats.reportedContent || 0, to: '/admin/reports', accent: 'text-emerald-400' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Administrator Dashboard</h1>
          <p className="text-sm text-zinc-400">
            Monitor platform health, organization verifications, reports, and user activity.
          </p>
        </div>
        {stats.pendingVerifications > 0 && (
          <Link to="/admin/verifications" className="btn-primary">
            {stats.pendingVerifications} Pending Verification(s)
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            to={c.to}
            className="card-surface p-5 transition-colors hover:border-blue-500"
          >
            <p className={`text-2xl font-extrabold ${c.accent}`}>{c.value}</p>
            <p className="mt-1 text-xs font-medium text-zinc-400">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="card-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Recent Platform Activity Logs</h2>
          <Link to="/admin/analytics" className="text-xs font-semibold text-blue-400 hover:underline">
            View Analytics
          </Link>
        </div>

        <div className="mt-4 divide-y divide-zinc-800">
          {logs.length === 0 ? (
            <p className="py-4 text-sm text-zinc-400">No activity logs recorded yet.</p>
          ) : (
            logs.map((log) => (
              <div key={log._id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <span className="font-bold text-emerald-400">{log.action}</span>
                  <span className="ml-2 text-zinc-400">
                    by {log.actor?.name || 'System'} ({log.actor?.role || 'SYSTEM'})
                  </span>
                </div>
                <span className="text-zinc-500">{formatRelativeTime(log.createdAt)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
