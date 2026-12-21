import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

const COLORS = ['#2563EB', '#10B981', '#3B82F6', '#22C55E', '#60A5FA', '#34D399'];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    adminService
      .getAnalytics()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading platform analytics..." />;

  const monthly = data?.monthlyTrends || [];
  const apps = data?.applicationBreakdown || [];
  const cats = data?.categoryDistribution || [];

  const tooltipStyle = {
    backgroundColor: '#09090B',
    borderColor: '#27272A',
    color: '#F4F4F5',
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Platform Analytics</h1>
        <p className="text-sm text-zinc-400">
          Real-time registration, project publishing, application, and completion statistics from
          MongoDB.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Registration Trends */}
        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-white">Registration Trends (6 Months)</h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="students"
                  stroke="#3B82F6"
                  strokeWidth={2.5}
                  name="Students"
                />
                <Line
                  type="monotone"
                  dataKey="organizations"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  name="Organizations"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Project Publishing & Completion Trends */}
        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-white">
            Project Publishing & Completion Trends
          </h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey="projects" fill="#2563EB" name="Published" />
                <Bar dataKey="completedProjects" fill="#10B981" name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Application Status Breakdown */}
        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-white">Application Statistics</h2>
          {apps.length === 0 ? (
            <p className="mt-8 text-center text-sm text-zinc-400">No applications yet.</p>
          ) : (
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={apps}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {apps.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Categories */}
        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-white">Projects by Category</h2>
          {cats.length === 0 ? (
            <p className="mt-8 text-center text-sm text-zinc-400">No projects yet.</p>
          ) : (
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cats} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                  <YAxis
                    dataKey="category"
                    type="category"
                    width={135}
                    tick={{ fontSize: 11, fill: '#A1A1AA' }}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#10B981" name="Projects" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
