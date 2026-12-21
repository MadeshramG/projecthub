import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collaborationService } from '../../services/collaborationService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function OrganizationApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await collaborationService.getOwnerApplications({
        status: statusFilter || undefined,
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

  const quickDecide = async (id, status) => {
    try {
      await collaborationService.reviewApplication(id, { status });
      toast.success(`Application ${status.toLowerCase()}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading all applications..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Applicant Review Inbox</h1>
          <p className="text-sm text-zinc-400">
            Review individual and team applications across all published projects.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-full sm:w-52"
        >
          <option value="">All Active</option>
          <option value="PENDING">Pending</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No Applications Matching Filter"
          description="Applications submitted by students to your projects will show up here."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/portfolio/${app.applicantProfile?.portfolioSlug || app.applicant?._id}`}
                    className="font-bold text-white hover:text-blue-400"
                  >
                    {app.applicant?.name}
                  </Link>
                  <StatusBadge status={app.status} />
                  <span className="text-xs font-medium text-emerald-400">
                    {app.applicationType}
                    {app.team ? ` (${app.team.name})` : ''}
                  </span>
                </div>
                <p className="text-xs font-semibold text-blue-400">
                  Project:{' '}
                  <Link to={`/projects/${app.project?._id}/applicants`} className="underline">
                    {app.project?.title}
                  </Link>
                </p>
                <p className="line-clamp-2 text-xs text-zinc-400">{app.coverLetter}</p>
                <p className="text-[11px] text-zinc-500">Applied {formatDate(app.createdAt)}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {['PENDING', 'UNDER_REVIEW'].includes(app.status) && (
                  <>
                    <button
                      type="button"
                      onClick={() => quickDecide(app._id, 'ACCEPTED')}
                      className="btn-primary py-2 text-xs"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => quickDecide(app._id, 'REJECTED')}
                      className="btn-danger py-2 text-xs"
                    >
                      Reject
                    </button>
                  </>
                )}
                <Link
                  to={`/projects/${app.project?._id}/applicants`}
                  className="btn-secondary py-2 text-xs"
                >
                  Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
