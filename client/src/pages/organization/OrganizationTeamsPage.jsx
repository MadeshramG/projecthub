import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { workspaceService } from '../../services/workspaceService';
import { organizationService } from '../../services/organizationService';
import { projectService } from '../../services/projectService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function OrganizationTeamsPage() {
  const [workspaces, setWorkspaces] = useState([]);
  const [shortlist, setShortlist] = useState([]);
  const [openProjects, setOpenProjects] = useState([]);
  const [inviteProjectMap, setInviteProjectMap] = useState({});
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadAll = async () => {
    setLoading(true);
    try {
      const [wsRes, slRes, projRes] = await Promise.all([
        workspaceService.getMyWorkspaces(),
        organizationService.getMyShortlist(),
        projectService.getMyProjects({ status: 'OPEN', limit: 30 }),
      ]);
      setWorkspaces(wsRes.data?.workspaces || []);
      setShortlist(slRes.data?.shortlist || []);
      const projs = projRes.data?.projects || [];
      setOpenProjects(projs);
      if (projs.length > 0) {
        const defaults = {};
        (slRes.data?.shortlist || []).forEach((item) => {
          defaults[item.studentUser?._id] = projs[0]._id;
        });
        setInviteProjectMap(defaults);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleInviteStudent = async (studentUserId) => {
    const projectId = inviteProjectMap[studentUserId] || openProjects[0]?._id;
    if (!projectId) {
      toast.error('Please publish an open project first.');
      return;
    }
    try {
      const res = await organizationService.inviteShortlistedStudent(studentUserId, { projectId });
      toast.success(res.message);
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRemoveShortlist = async (studentUserId) => {
    try {
      await organizationService.toggleShortlistStudent(studentUserId);
      setShortlist((prev) => prev.filter((s) => s.studentUser?._id !== studentUserId));
      toast.success('Removed from shortlist.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading project teams..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Project Team Management</h1>
        <p className="text-sm text-zinc-400">
          View accepted student members, workspace progress, and active deliverables across your
          projects.
        </p>
      </div>

      {workspaces.length === 0 ? (
        <EmptyState
          title="No Project Teams Yet"
          description="Publish a project and accept student applicants to form active teams."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {workspaces.map((ws) => (
            <div key={ws._id} className="card-surface p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white">{ws.project?.title}</h3>
                  <p className="text-xs text-emerald-400">
                    Progress: {ws.progressPercentage || 0}%
                  </p>
                </div>
                <StatusBadge status={ws.status} />
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xs font-bold uppercase text-zinc-400">
                  Enrolled Members ({ws.members?.length || 0})
                </p>
                {ws.members?.length === 0 ? (
                  <p className="text-xs text-zinc-500">No members accepted yet.</p>
                ) : (
                  ws.members.map((m) => (
                    <div
                      key={m.user?._id}
                      className="flex items-center justify-between border border-zinc-800 bg-black px-3 py-2 text-sm"
                    >
                      <Link
                        to={`/portfolio/${m.user?._id}`}
                        className="font-semibold text-white hover:text-blue-400"
                      >
                        {m.user?.name}
                      </Link>
                      <span className="text-xs font-medium text-emerald-400">{m.role}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-5 flex gap-2 border-t border-zinc-800 pt-4">
                <Link to={`/workspace/${ws.project?._id}`} className="btn-primary flex-1 py-2 text-xs">
                  Open Workspace
                </Link>
                <Link
                  to={`/projects/${ws.project?._id}/applicants`}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  Manage Applicants
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Talent Shortlist & Direct Invitations */}
      <div className="space-y-4 border-t border-zinc-800 pt-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              Saved Talent Shortlist ({shortlist.length})
            </h2>
            <p className="text-xs text-zinc-400">
              Shortlist students from Find Teammates and invite them directly to apply for your
              open projects.
            </p>
          </div>
          <Link to="/find-teammates" className="btn-secondary py-2 text-xs">
            Browse Find Teammates
          </Link>
        </div>

        {shortlist.length === 0 ? (
          <EmptyState
            title="No Shortlisted Students Yet"
            description="Visit Find Teammates and click Shortlist on promising student profiles."
          />
        ) : (
          <div className="space-y-3">
            {shortlist.map((entry) => {
              const sid = entry.studentUser?._id;
              return (
                <div
                  key={entry._id}
                  className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      to={`/portfolio/${entry.studentProfile?.portfolioSlug || sid}`}
                      className="font-bold text-white hover:text-blue-400"
                    >
                      {entry.studentProfile?.fullName || entry.studentUser?.name}
                    </Link>
                    <p className="text-xs text-zinc-400">
                      {entry.studentProfile?.collegeName} · {entry.studentProfile?.department}
                    </p>
                    {entry.invitedProject && (
                      <p className="mt-1 text-xs font-semibold text-emerald-400">
                        Invited to: {entry.invitedProject.title}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {openProjects.length > 0 && (
                      <>
                        <select
                          value={inviteProjectMap[sid] || openProjects[0]._id}
                          onChange={(e) =>
                            setInviteProjectMap({ ...inviteProjectMap, [sid]: e.target.value })
                          }
                          className="input-field w-52 py-1.5 text-xs"
                        >
                          {openProjects.map((p) => (
                            <option key={p._id} value={p._id}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleInviteStudent(sid)}
                          className="btn-primary py-1.5 text-xs"
                        >
                          Invite to Apply
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveShortlist(sid)}
                      className="btn-danger py-1.5 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
