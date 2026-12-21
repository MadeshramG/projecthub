import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSkeleton';
import EmptyState from '../../components/ui/EmptyState';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading your student dashboard..." />;

  const stats = data?.stats || {};
  const recommended = data?.recommendedProjects || [];
  const skillGap = data?.skillGapAnalysis || [];
  const recentApplications = data?.recentApplications || [];
  const activeProjects = data?.activeProjects || [];
  const deadlines = [
    ...(data?.upcomingDeadlines?.tasks || []).map((t) => ({
      id: t._id,
      kind: 'Task',
      title: t.title,
      projectTitle: t.project?.title,
      date: t.deadline,
    })),
    ...(data?.upcomingDeadlines?.milestones || []).map((m) => ({
      id: m._id,
      kind: 'Milestone',
      title: m.title,
      projectTitle: m.project?.title,
      date: m.dueDate,
    })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <div className="space-y-8">
      {/* Welcome & Profile Completion */}
      <div className="card-surface flex flex-col justify-between gap-6 border-blue-500/40 bg-gradient-to-r from-black via-blue-950/60 to-emerald-950/40 p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="inline-block border border-emerald-500/50 bg-black px-3 py-1 text-xs font-bold uppercase text-emerald-400">
            Student Builder Workspace
          </span>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-300">
            Track your applications, collaborate in project workspaces, and discover skill-matched
            opportunities.
          </p>
          {data?.profile && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="border border-blue-500 bg-blue-950 px-2.5 py-1 text-xs font-bold text-blue-300">
                {data.profile.points || 0} Contribution Points
              </span>
              {(data.profile.badges || []).map((b) => (
                <span
                  key={b.code}
                  className="border border-emerald-500/60 bg-black px-2 py-1 text-[11px] font-bold text-emerald-400"
                >
                  {b.label}
                </span>
              ))}
              <Link to="/leaderboard" className="text-xs font-bold text-emerald-400 hover:underline">
                View Leaderboard
              </Link>
            </div>
          )}
        </div>

        <div className="w-full max-w-xs border border-zinc-700 bg-black p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
            <span>Profile Completion</span>
            <span className="text-emerald-400">{stats.profileCompletion || 0}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden bg-zinc-800">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${stats.profileCompletion || 0}%` }}
            />
          </div>
          <Link
            to="/student/settings"
            className="mt-3 inline-block text-xs font-bold text-blue-400 hover:underline"
          >
            Complete your profile
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Total Applications',
            value: stats.applicationsCount || 0,
            accent: 'text-blue-400',
            to: '/student/applications',
          },
          {
            label: 'Active Workspaces',
            value: stats.activeProjectsCount || 0,
            accent: 'text-emerald-400',
            to: '/student/projects',
          },
          {
            label: 'Completed Projects',
            value: stats.completedProjectsCount || 0,
            accent: 'text-blue-400',
            to: '/student/portfolio',
          },
          {
            label: 'Unread Notifications',
            value: stats.unreadNotificationsCount || 0,
            accent: 'text-emerald-400',
            to: '/notifications',
          },
        ].map((kpi) => (
          <Link
            key={kpi.label}
            to={kpi.to}
            className="card-surface p-5 transition-colors hover:border-blue-500"
          >
            <p className={`text-2xl font-extrabold ${kpi.accent}`}>{kpi.value}</p>
            <p className="mt-1 text-xs font-medium text-zinc-400">{kpi.label}</p>
          </Link>
        ))}
      </div>

      {/* Skill-Matched Project Recommendations */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Recommended Projects for Your Skills
            </h2>
            <p className="text-xs text-zinc-400">
              Ranked by skill match percentage against your student profile
            </p>
          </div>
          <Link to="/projects" className="text-sm font-semibold text-blue-400 hover:underline">
            Explore all
          </Link>
        </div>

        {recommended.length === 0 ? (
          <EmptyState
            title="No Open Recommendations Yet"
            description="Add technical skills in Settings and explore open marketplace listings."
            action={
              <Link to="/projects" className="btn-primary">
                Browse Marketplace
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {recommended.map((proj) => {
              const rec = proj.recommendation || {};
              return (
                <div key={proj._id} className="card-surface flex flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="border border-blue-500/40 bg-black px-2.5 py-1 text-xs font-semibold text-blue-400">
                      {proj.category}
                    </span>
                    <span className="border border-emerald-500 bg-emerald-950 px-2.5 py-1 text-xs font-bold text-emerald-400">
                      {rec.matchingScore || 0}% Match
                    </span>
                  </div>

                  <Link
                    to={`/projects/${proj._id}`}
                    className="mt-3 line-clamp-1 text-base font-bold text-white hover:text-blue-400"
                  >
                    {proj.title}
                  </Link>
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{proj.description}</p>

                  {rec.matchingSkills?.length > 0 && (
                    <p className="mt-3 text-[11px] font-semibold text-emerald-400">
                      Matching: {rec.matchingSkills.join(', ')}
                    </p>
                  )}
                  {rec.missingSkills?.length > 0 && (
                    <p className="mt-1 text-[11px] text-zinc-500">
                      To learn: {rec.missingSkills.slice(0, 3).join(', ')}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-zinc-800 pt-3.5 text-xs text-zinc-400">
                    <span>{proj.availablePositions} spots left</span>
                    <Link
                      to={`/projects/${proj._id}`}
                      className="font-bold text-blue-400 hover:underline"
                    >
                      View & Apply
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Skill Gap Analyzer */}
      {skillGap.length > 0 && (
        <section className="card-surface p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-white">Skill Gap Roadmap</h2>
              <p className="text-xs text-zinc-400">
                Top requested skills across open ProjectHub opportunities that you can add next
              </p>
            </div>
            <Link to="/student/settings" className="text-xs font-semibold text-emerald-400 hover:underline">
              Update My Skills
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {skillGap.map((item) => (
              <Link
                key={item.skill}
                to={`/projects?skill=${encodeURIComponent(item.skill)}`}
                className="flex items-center justify-between border border-zinc-800 bg-black px-4 py-3 text-sm transition-colors hover:border-blue-500"
              >
                <span className="font-bold text-white">{item.skill}</span>
                <span className="border border-blue-500/40 bg-blue-950 px-2 py-0.5 text-xs font-semibold text-blue-300">
                  {item.demandCount} project(s)
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Active Workspaces & Recent Applications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Active Projects</h2>
            <Link to="/student/projects" className="text-xs font-semibold text-blue-400">
              View all
            </Link>
          </div>
          {activeProjects.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-400">No active project workspaces yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {activeProjects.map((ws) => (
                <Link
                  key={ws._id}
                  to={`/workspace/${ws.project?._id}`}
                  className="block border border-zinc-800 bg-black p-4 transition-colors hover:border-blue-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{ws.project?.title}</span>
                    <StatusBadge status={ws.status} />
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden bg-zinc-800">
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${ws.progressPercentage || 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-emerald-400">
                      {ws.progressPercentage || 0}%
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Recent Applications</h2>
            <Link to="/student/applications" className="text-xs font-semibold text-blue-400">
              Manage all
            </Link>
          </div>
          {recentApplications.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-400">You have not applied to any projects yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentApplications.map((app) => (
                <div
                  key={app._id}
                  className="flex items-center justify-between border border-zinc-800 bg-black p-3.5"
                >
                  <div className="min-w-0 pr-3">
                    <Link
                      to={`/projects/${app.project?._id}`}
                      className="block truncate text-sm font-semibold text-white hover:text-blue-400"
                    >
                      {app.project?.title}
                    </Link>
                    <p className="text-xs text-zinc-400">
                      {app.applicationType} · Applied {formatRelativeTime(app.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Deadlines & Recent Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-white">Upcoming Deadlines</h2>
          {deadlines.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-400">No upcoming task or milestone deadlines.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {deadlines.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between border border-zinc-800 bg-black px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <span className="mr-2 border border-blue-500/50 bg-blue-950 px-1.5 py-0.5 text-[10px] font-bold text-blue-300">
                      {d.kind}
                    </span>
                    <span className="font-medium text-white">{d.title}</span>
                    {d.projectTitle && (
                      <p className="text-xs text-zinc-400">{d.projectTitle}</p>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-emerald-400">
                    {formatDate(d.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Recent Notifications</h2>
            <Link to="/notifications" className="text-xs font-semibold text-blue-400">
              Open Center
            </Link>
          </div>
          {(data?.recentNotifications || []).length === 0 ? (
            <p className="mt-4 text-sm text-zinc-400">No notifications yet.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.recentNotifications.map((n) => (
                <li
                  key={n._id}
                  className={`flex items-start gap-3 border border-zinc-800 bg-black px-3.5 py-2.5 ${
                    !n.isRead ? 'border-l-2 border-l-blue-500' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white">{n.title}</p>
                    <p className="line-clamp-1 text-xs text-zinc-400">{n.message}</p>
                  </div>
                  <span className="text-[11px] text-zinc-500">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
