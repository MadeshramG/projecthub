import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collaborationService } from '../../services/collaborationService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function StudentApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await collaborationService.getMyApplications({
        status: statusFilter || undefined,
        limit: 50,
      });
      setApplications(res.data?.applications || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await collaborationService.withdrawApplication(withdrawTarget._id);
      toast.success('Application withdrawn.');
      setWithdrawTarget(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) return <PageLoader label="Loading your applications..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">My Applications</h1>
          <p className="text-sm text-zinc-400">
            Track status updates and manage pending applications.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-full sm:w-52"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
          <option value="WITHDRAWN">Withdrawn</option>
        </select>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No Applications Found"
          description="Explore open project opportunities and submit your first application."
          action={
            <Link to="/projects" className="btn-primary">
              Explore Projects
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to={`/projects/${app.project?._id}`}
                    className="text-base font-bold text-white hover:text-blue-400"
                  >
                    {app.project?.title || 'Project'}
                  </Link>
                  <StatusBadge status={app.status} />
                  <span className="border border-zinc-700 bg-black px-2 py-0.5 text-xs font-medium text-zinc-300">
                    {app.applicationType}
                    {app.team ? ` · ${app.team.name}` : ''}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-zinc-400">{app.coverLetter}</p>
                {app.selectionNotes && (
                  <p className="border border-blue-500/40 bg-blue-950/50 px-3 py-1.5 text-xs text-blue-300">
                    Owner Note: {app.selectionNotes}
                  </p>
                )}
                {app.interviewSchedule?.scheduledAt && (
                  <div className="border border-emerald-500/50 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-300">
                    Interview / Kickoff: {new Date(app.interviewSchedule.scheduledAt).toLocaleString()} ·{' '}
                    <a
                      href={app.interviewSchedule.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-blue-400 underline"
                    >
                      Join Meeting
                    </a>
                    {app.interviewSchedule.notes ? ` (${app.interviewSchedule.notes})` : ''}
                  </div>
                )}
                <p className="text-[11px] text-zinc-500">
                  Submitted {formatDate(app.createdAt)} · Deadline{' '}
                  {formatDate(app.project?.applicationDeadline)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {app.status === 'ACCEPTED' && app.project?._id && (
                  <Link to={`/workspace/${app.project._id}`} className="btn-primary py-2 text-xs">
                    Workspace
                  </Link>
                )}
                {['PENDING', 'UNDER_REVIEW'].includes(app.status) && (
                  <button
                    type="button"
                    onClick={() => setWithdrawTarget(app)}
                    className="btn-danger py-2 text-xs"
                  >
                    Withdraw
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw Application?"
        message={`Are you sure you want to withdraw your application for "${withdrawTarget?.project?.title}"?`}
        confirmText="Withdraw"
        loading={withdrawing}
        onCancel={() => setWithdrawTarget(null)}
        onConfirm={handleWithdraw}
      />
    </div>
  );
}
