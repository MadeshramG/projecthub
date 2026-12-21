import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collaborationService } from '../../services/collaborationService';
import { projectService } from '../../services/projectService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { TEAM_ROLES } from '../../utils/constants';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function StudentTeamsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [myTeams, setMyTeams] = useState([]);
  const [openTeams, setOpenTeams] = useState([]);
  const [invitations, setInvitations] = useState({ incoming: [], outgoing: [] });
  const [openProjects, setOpenProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [newTeam, setNewTeam] = useState({
    name: '',
    description: '',
    projectId: '',
    maxSize: 4,
    isOpenForRequests: true,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [mineRes, openRes, invRes, projRes] = await Promise.all([
        collaborationService.getMyTeams(),
        collaborationService.listTeams({ openOnly: 'true', limit: 20 }),
        collaborationService.getMyInvitations(),
        projectService.getProjects({ status: 'OPEN', limit: 30 }),
      ]);
      setMyTeams(mineRes.data?.teams || []);
      setOpenTeams(openRes.data?.teams || []);
      setInvitations(invRes.data || { incoming: [], outgoing: [] });
      setOpenProjects(projRes.data?.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    try {
      await collaborationService.createTeam({
        ...newTeam,
        projectId: newTeam.projectId || null,
        maxSize: Number(newTeam.maxSize),
      });
      toast.success('Team created successfully!');
      setShowCreate(false);
      setNewTeam({
        name: '',
        description: '',
        projectId: '',
        maxSize: 4,
        isOpenForRequests: true,
      });
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRespond = async (id, decision) => {
    try {
      await collaborationService.respondInvitation(id, decision);
      toast.success(`Request ${decision.toLowerCase()}.`);
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRoleChange = async (teamId, memberId, role) => {
    try {
      await collaborationService.assignMemberRole(teamId, memberId, role);
      toast.success('Member role updated.');
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRemoveMember = async (teamId, memberId) => {
    try {
      await collaborationService.removeMember(teamId, memberId);
      toast.success('Member removed.');
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleLeaveTeam = async (teamId) => {
    try {
      await collaborationService.leaveTeam(teamId);
      toast.success('You left the team.');
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteTeam = async (teamId) => {
    try {
      await collaborationService.deleteTeam(teamId);
      toast.success('Team deleted.');
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleJoinRequest = async (teamId) => {
    try {
      await collaborationService.sendInvitation({
        teamId,
        type: 'JOIN_REQUEST',
        proposedRole: 'Frontend Developer',
        message: 'I would like to join your team and contribute!',
      });
      toast.success('Join request sent to team leader!');
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading teams and invitations..." />;

  const myTeamIds = new Set(myTeams.map((t) => t._id));
  const joinableTeams = openTeams.filter((t) => !myTeamIds.has(t._id));

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Team Management</h1>
          <p className="text-sm text-zinc-400">
            Create teams, assign engineering roles, and manage invitations.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/find-teammates" className="btn-secondary">
            Find Teammates
          </Link>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-primary"
          >
            Create Team
          </button>
        </div>
      </div>

      {/* Create Team Form */}
      {showCreate && (
        <form onSubmit={handleCreateTeam} className="card-surface space-y-4 p-6">
          <h2 className="text-lg font-bold text-white">Create New Collaboration Team</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Team Name (e.g. CloudBuilders)"
              value={newTeam.name}
              onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              min={1}
              max={20}
              value={newTeam.maxSize}
              onChange={(e) => setNewTeam({ ...newTeam, maxSize: e.target.value })}
              placeholder="Max Team Size"
              className="input-field"
            />
          </div>
          <select
            value={newTeam.projectId}
            onChange={(e) => setNewTeam({ ...newTeam, projectId: e.target.value })}
            className="input-field"
          >
            <option value="">Optional: Associate with an Open Project</option>
            {openProjects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title} (Max {p.requiredTeamSize} members)
              </option>
            ))}
          </select>
          <textarea
            rows={3}
            placeholder="Describe your team's focus and skills needed..."
            value={newTeam.description}
            onChange={(e) => setNewTeam({ ...newTeam, description: e.target.value })}
            className="input-field"
          />
          <label className="inline-flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={newTeam.isOpenForRequests}
              onChange={(e) => setNewTeam({ ...newTeam, isOpenForRequests: e.target.checked })}
            />
            Allow other students to send join requests
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Team
            </button>
          </div>
        </form>
      )}

      {/* Incoming Invitations / Join Requests */}
      {invitations.incoming?.filter((i) => i.status === 'PENDING').length > 0 && (
        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-white">
            Pending Invitations & Join Requests
          </h2>
          <div className="mt-4 space-y-3">
            {invitations.incoming
              .filter((i) => i.status === 'PENDING')
              .map((inv) => (
                <div
                  key={inv._id}
                  className="flex flex-col justify-between gap-3 border border-blue-500/40 bg-blue-950/30 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      {inv.type === 'INVITATION'
                        ? `Invited to join "${inv.team?.name}"`
                        : `${inv.sender?.name} wants to join "${inv.team?.name}"`}
                    </p>
                    <p className="text-xs text-zinc-300">
                      From {inv.sender?.name} · Role: {inv.proposedRole}
                      {inv.message ? ` — "${inv.message}"` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleRespond(inv._id, 'ACCEPTED')}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespond(inv._id, 'REJECTED')}
                      className="btn-danger py-1.5 text-xs"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* My Teams */}
      <section>
        <h2 className="mb-4 text-lg font-extrabold text-white">My Teams ({myTeams.length})</h2>
        {myTeams.length === 0 ? (
          <EmptyState
            title="You are not in any teams yet"
            description="Create a team or request to join an open team below."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {myTeams.map((team) => {
              const isLeader = team.leader?._id === user._id || team.leader === user._id;
              return (
                <div key={team._id} className="card-surface p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-white">{team.name}</h3>
                      {team.project && (
                        <Link
                          to={`/projects/${team.project._id}`}
                          className="text-xs font-semibold text-blue-400 hover:underline"
                        >
                          Project: {team.project.title}
                        </Link>
                      )}
                    </div>
                    <span className="border border-emerald-500/50 bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-400">
                      {team.members.length} / {team.maxSize} members
                    </span>
                  </div>

                  {team.description && (
                    <p className="mt-2 text-xs text-zinc-400">{team.description}</p>
                  )}

                  <div className="mt-4 space-y-2 border-t border-zinc-800 pt-4">
                    <p className="text-xs font-bold uppercase text-zinc-400">Team Roster</p>
                    {team.members.map((m) => {
                      const memberId = m.user?._id || m.user;
                      const isTeamLeader = memberId === (team.leader?._id || team.leader);
                      return (
                        <div
                          key={memberId}
                          className="flex flex-wrap items-center justify-between gap-2 border border-zinc-800 bg-black px-3 py-2"
                        >
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {m.user?.name || 'Member'}
                              {isTeamLeader && (
                                <span className="ml-2 text-[10px] font-bold uppercase text-emerald-400">
                                  Leader
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-zinc-400">{m.user?.email}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            {isLeader ? (
                              <select
                                value={m.role}
                                onChange={(e) =>
                                  handleRoleChange(team._id, memberId, e.target.value)
                                }
                                className="border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-medium text-zinc-100"
                              >
                                {TEAM_ROLES.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <StatusBadge status={m.role} />
                            )}

                            {isLeader && !isTeamLeader && (
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(team._id, memberId)}
                                className="btn-danger px-2 py-1 text-xs"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex justify-end gap-2 border-t border-zinc-800 pt-4">
                    {isLeader ? (
                      <>
                        <Link to="/find-teammates" className="btn-secondary py-1.5 text-xs">
                          Invite Teammates
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteTeam(team._id)}
                          className="btn-danger py-1.5 text-xs"
                        >
                          Delete Team
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleLeaveTeam(team._id)}
                        className="btn-danger py-1.5 text-xs"
                      >
                        Leave Team
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Open Teams to Join */}
      {joinableTeams.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-extrabold text-white">
            Open Teams Looking for Members
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {joinableTeams.map((team) => (
              <div key={team._id} className="card-surface flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white">{team.name}</h3>
                  <span className="text-xs font-semibold text-emerald-400">
                    {team.members.length}/{team.maxSize}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">Led by {team.leader?.name}</p>
                {team.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-zinc-300">{team.description}</p>
                )}
                <button
                  type="button"
                  disabled={team.members.length >= team.maxSize}
                  onClick={() => handleJoinRequest(team._id)}
                  className="btn-secondary mt-auto w-full py-2 text-xs"
                >
                  {team.members.length >= team.maxSize ? 'Team Full' : 'Request to Join'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
