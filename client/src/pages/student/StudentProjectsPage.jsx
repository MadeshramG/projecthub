import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { workspaceService } from '../../services/workspaceService';
import { projectService } from '../../services/projectService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import ProjectCard from '../../components/projects/ProjectCard';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function StudentProjectsPage() {
  const [tab, setTab] = useState('workspaces');
  const [workspaces, setWorkspaces] = useState([]);
  const [myProjects, setMyProjects] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const toast = useToast();

  const loadAll = async () => {
    setLoading(true);
    try {
      const [wsRes, mineRes, bmRes] = await Promise.all([
        workspaceService.getMyWorkspaces(),
        projectService.getMyProjects(),
        projectService.getBookmarkedProjects(),
      ]);
      setWorkspaces(wsRes.data?.workspaces || []);
      setMyProjects(mineRes.data?.projects || []);
      setBookmarks(bmRes.data?.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleStatus = async (project) => {
    const nextStatus = project.status === 'OPEN' ? 'PAUSED' : 'OPEN';
    try {
      await projectService.updateProjectStatus(project._id, nextStatus);
      toast.success(`Project status changed to ${nextStatus}`);
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await projectService.deleteProject(deleteTarget._id);
      toast.success('Project removed.');
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRemoveBookmark = async (projectId) => {
    try {
      await projectService.toggleBookmark(projectId);
      setBookmarks((prev) => prev.filter((p) => p._id !== projectId));
      toast.success('Bookmark removed.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading your projects..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">My Projects</h1>
          <p className="text-sm text-zinc-400">
            Access active project workspaces, manage your published ideas, and view bookmarks.
          </p>
        </div>
        <Link to="/projects/new" className="btn-primary">
          Publish Project Idea
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {[
          { key: 'workspaces', label: `Active Workspaces (${workspaces.length})` },
          { key: 'published', label: `My Published Ideas (${myProjects.length})` },
          { key: 'bookmarks', label: `Bookmarked (${bookmarks.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`border px-4 py-2 text-sm font-semibold transition ${
              tab === t.key
                ? 'border-blue-500 bg-blue-600 text-white'
                : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-emerald-500 hover:text-emerald-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'workspaces' &&
        (workspaces.length === 0 ? (
          <EmptyState
            title="No Project Workspaces Yet"
            description="Once your application is accepted or you publish a project, its workspace appears here."
            action={
              <Link to="/projects" className="btn-primary">
                Explore Projects
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {workspaces.map((ws) => (
              <div key={ws._id} className="card-surface flex flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-blue-400">
                    {ws.project?.category}
                  </span>
                  <StatusBadge status={ws.status} />
                </div>
                <h3 className="mt-2 text-lg font-bold text-white">{ws.project?.title}</h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Owner: {ws.owner?.name} · {(ws.members || []).length} team member(s)
                </p>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold text-zinc-300">
                    <span>Overall Progress</span>
                    <span className="text-emerald-400">{ws.progressPercentage || 0}%</span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden bg-zinc-800">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${ws.progressPercentage || 0}%` }}
                    />
                  </div>
                </div>

                <Link
                  to={`/workspace/${ws.project?._id}`}
                  className="btn-primary mt-5 w-full py-2.5 text-xs"
                >
                  Open Project Workspace
                </Link>
              </div>
            ))}
          </div>
        ))}

      {tab === 'published' &&
        (myProjects.length === 0 ? (
          <EmptyState
            title="No Published Project Ideas"
            description="Have a great software idea? Publish it to recruit collaborators."
            action={
              <Link to="/projects/new" className="btn-primary">
                Publish Idea
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {myProjects.map((proj) => (
              <div
                key={proj._id}
                className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/projects/${proj._id}`}
                      className="text-base font-bold text-white hover:text-blue-400"
                    >
                      {proj.title}
                    </Link>
                    <StatusBadge status={proj.status} />
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    {proj.category} · {proj.applicantsCount} applicants · {proj.availablePositions}/
                    {proj.requiredTeamSize} spots open
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/projects/${proj._id}/applicants`}
                    className="btn-secondary py-2 text-xs"
                  >
                    Applicants
                  </Link>
                  <Link to={`/projects/${proj._id}/edit`} className="btn-secondary py-2 text-xs">
                    Edit
                  </Link>
                  {['OPEN', 'PAUSED'].includes(proj.status) && (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(proj)}
                      className="btn-secondary py-2 text-xs"
                    >
                      {proj.status === 'OPEN' ? 'Pause' : 'Reopen'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(proj)}
                    className="btn-danger py-2 text-xs"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}

      {tab === 'bookmarks' &&
        (bookmarks.length === 0 ? (
          <EmptyState
            title="No Bookmarked Projects"
            description="Bookmark projects from the marketplace to revisit them later."
            action={
              <Link to="/projects" className="btn-primary">
                Explore Projects
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((p) => (
              <ProjectCard
                key={p._id}
                project={p}
                canBookmark
                onToggleBookmark={handleRemoveBookmark}
              />
            ))}
          </div>
        ))}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        message={`Delete "${deleteTarget?.title}"? Projects with accepted members will be closed instead of deleted.`}
        confirmText="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
