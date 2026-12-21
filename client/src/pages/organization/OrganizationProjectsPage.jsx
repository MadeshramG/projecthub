import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function OrganizationProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await projectService.getMyProjects({ limit: 50 });
      setProjects(res.data?.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changeStatus = async (id, status) => {
    try {
      await projectService.updateProjectStatus(id, status);
      toast.success(`Project updated to ${status}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await projectService.deleteProject(deleteTarget._id);
      toast.success('Project deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading organization projects..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">My Projects</h1>
          <p className="text-sm text-zinc-400">
            Manage published projects, pause/reopen applications, and access workspaces.
          </p>
        </div>
        <Link to="/projects/new" className="btn-primary">
          Post New Project
        </Link>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          title="No Projects Published Yet"
          description="Create your first real-world project opportunity to attract student teams."
          action={
            <Link to="/projects/new" className="btn-primary">
              Post Project
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <div
              key={p._id}
              className="card-surface flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to={`/projects/${p._id}`}
                    className="text-base font-bold text-white hover:text-blue-400"
                  >
                    {p.title}
                  </Link>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {p.category} · {p.acceptedCount}/{p.requiredTeamSize} filled ·{' '}
                  {p.applicantsCount} applicants · Deadline {formatDate(p.applicationDeadline)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/workspace/${p._id}`} className="btn-primary py-2 text-xs">
                  Workspace
                </Link>
                <Link
                  to={`/projects/${p._id}/applicants`}
                  className="btn-secondary py-2 text-xs"
                >
                  Applicants ({p.applicantsCount})
                </Link>
                <Link to={`/projects/${p._id}/edit`} className="btn-secondary py-2 text-xs">
                  Edit
                </Link>
                {p.status === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() => changeStatus(p._id, 'PAUSED')}
                    className="btn-secondary py-2 text-xs"
                  >
                    Pause
                  </button>
                )}
                {['PAUSED', 'CLOSED', 'DRAFT'].includes(p.status) && (
                  <button
                    type="button"
                    onClick={() => changeStatus(p._id, 'OPEN')}
                    className="btn-secondary py-2 text-xs"
                  >
                    Open
                  </button>
                )}
                {p.status === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() => changeStatus(p._id, 'CLOSED')}
                    className="btn-secondary py-2 text-xs"
                  >
                    Close
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  className="btn-danger py-2 text-xs"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmText="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
