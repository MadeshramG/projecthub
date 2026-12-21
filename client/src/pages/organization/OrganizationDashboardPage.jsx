import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { organizationService } from '../../services/organizationService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatRelativeTime } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function OrganizationDashboardPage() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    organizationService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading organization dashboard..." />;

  const stats = data?.stats || {};
  const perf = data?.projectPerformance || [];
  const recentApplicants = data?.recentApplicants || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="card-surface flex flex-col justify-between gap-4 border-blue-500/40 bg-gradient-to-r from-black via-blue-950/60 to-emerald-950/40 p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold sm:text-3xl">{user?.name}</h1>
            {profile?.isVerified && (
              <span className="border border-emerald-500 bg-emerald-950 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                Verified
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-300">
            Publish technical opportunities, evaluate student applicants, and track milestone
            deliverables.
          </p>
        </div>

        <div className="flex gap-2">
          {!profile?.isVerified && (
            <Link to="/organization/profile" className="btn-secondary">
              Request Verification
            </Link>
          )}
          <Link to="/projects/new" className="btn-primary">
            Post Project
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Published Projects', value: stats.publishedProjects || 0, color: 'text-blue-400' },
          { label: 'Active Projects', value: stats.activeProjects || 0, color: 'text-emerald-400' },
          { label: 'Total Applications', value: stats.totalApplications || 0, color: 'text-blue-400' },
          { label: 'Pending Review', value: stats.pendingApplications || 0, color: 'text-emerald-400' },
        ].map((kpi) => (
          <div key={kpi.label} className="card-surface p-5">
            <p className={`text-2xl font-extrabold ${kpi.color}`}>{kpi.value}</p>
            <p className="mt-1 text-xs font-medium text-zinc-400">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Chart + Recent Applicants */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-white">Project Performance</h2>
          <p className="text-xs text-zinc-400">Applicants & accepted members across recent listings</p>
          {perf.length === 0 ? (
            <p className="mt-8 text-center text-sm text-zinc-400">
              Publish your first project to view performance metrics.
            </p>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perf}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                  <XAxis dataKey="title" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#09090B',
                      borderColor: '#27272A',
                      color: '#F4F4F5',
                    }}
                  />
                  <Bar dataKey="applicants" fill="#2563EB" name="Applicants" />
                  <Bar dataKey="accepted" fill="#10B981" name="Accepted" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Recent Applicants</h2>
            <Link to="/organization/applications" className="text-xs font-semibold text-blue-400">
              Review all
            </Link>
          </div>
          {recentApplicants.length === 0 ? (
            <p className="mt-6 text-sm text-zinc-400">No applications received yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentApplicants.map((app) => (
                <div
                  key={app._id}
                  className="flex items-center justify-between border border-zinc-800 bg-black p-3.5"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-white">
                      {app.applicant?.name}
                    </p>
                    <p className="truncate text-xs text-zinc-400">
                      {app.project?.title} · {formatRelativeTime(app.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={app.status} />
                    <Link
                      to={`/projects/${app.project?._id}/applicants`}
                      className="text-xs font-bold text-blue-400 hover:underline"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
