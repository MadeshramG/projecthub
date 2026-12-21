import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { collaborationService } from '../../services/collaborationService';
import { organizationService } from '../../services/organizationService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { TEAM_ROLES } from '../../utils/constants';
import { resolveMediaUrl } from '../../utils/formatters';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { CardSkeleton } from '../../components/ui/LoadingSkeleton';

export default function FindTeammatesPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('');
  const [department, setDepartment] = useState('');
  const [college, setCollege] = useState('');
  const [complementary, setComplementary] = useState(true);
  const [page, setPage] = useState(1);

  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  const [myTeams, setMyTeams] = useState([]);
  const [shortlistedIds, setShortlistedIds] = useState(new Set());
  const [inviteTarget, setInviteTarget] = useState(null);
  const [inviteTeamId, setInviteTeamId] = useState('');
  const [proposedRole, setProposedRole] = useState('Frontend Developer');
  const [inviteMessage, setInviteMessage] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);

  const debouncedSearch = useDebounce(search, 350);
  const debouncedSkill = useDebounce(skill, 350);

  useEffect(() => {
    let active = true;
    const loadStudents = async () => {
      setLoading(true);
      try {
        const res = await studentService.listStudents({
          page,
          limit: 9,
          search: debouncedSearch || undefined,
          skill: debouncedSkill || undefined,
          department: department || undefined,
          college: college || undefined,
          complementary: complementary ? 'true' : 'false',
        });
        if (active) {
          setStudents(res.data?.students || []);
          setMeta(res.meta || null);
        }
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStudents();
    return () => {
      active = false;
    };
  }, [debouncedSearch, debouncedSkill, department, college, complementary, page]);

  useEffect(() => {
    if (user?.role === 'STUDENT') {
      collaborationService
        .getMyTeams()
        .then((res) => {
          const led = (res.data?.teams || []).filter(
            (t) => t.leader?._id === user._id || t.leader === user._id
          );
          setMyTeams(led);
          if (led.length > 0) setInviteTeamId(led[0]._id);
        })
        .catch(() => {});
    } else if (user?.role === 'ORGANIZATION') {
      organizationService
        .getMyShortlist()
        .then((res) => {
          const ids = new Set(
            (res.data?.shortlist || []).map((e) => e.studentUser?._id || e.studentUser)
          );
          setShortlistedIds(ids);
        })
        .catch(() => {});
    }
  }, [user?._id, user?.role]);

  const handleToggleShortlist = async (studentUserId) => {
    try {
      const res = await organizationService.toggleShortlistStudent(studentUserId);
      setShortlistedIds((prev) => {
        const next = new Set(prev);
        if (res.data?.shortlisted) next.add(studentUserId);
        else next.delete(studentUserId);
        return next;
      });
      toast.success(res.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteTarget || !inviteTeamId) return;
    setSendingInvite(true);
    try {
      await collaborationService.sendInvitation({
        teamId: inviteTeamId,
        recipientId: inviteTarget.user?._id || inviteTarget.user,
        type: 'INVITATION',
        proposedRole,
        message: inviteMessage,
      });
      toast.success(`Collaboration invitation sent to ${inviteTarget.fullName}!`);
      setInviteTarget(null);
      setInviteMessage('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSendingInvite(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Find Teammates</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Connect with student developers, designers, and researchers across colleges.
          </p>
        </div>
        {user?.role === 'STUDENT' && (
          <Link to="/student/teams" className="btn-secondary">
            Manage My Teams
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card-surface mt-6 p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by student name..."
            className="input-field"
          />
          <input
            type="text"
            value={skill}
            onChange={(e) => {
              setSkill(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by skill (e.g. React, Python)"
            className="input-field"
          />
          <input
            type="text"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by department"
            className="input-field"
          />
          <input
            type="text"
            value={college}
            onChange={(e) => {
              setCollege(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by college"
            className="input-field"
          />
        </div>

        {user?.role === 'STUDENT' && (
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-emerald-400">
            <input
              type="checkbox"
              checked={complementary}
              onChange={(e) => setComplementary(e.target.checked)}
              className="border-zinc-700 bg-black text-blue-600 focus:ring-blue-500"
            />
            Recommend students with complementary skills first
          </label>
        )}
      </div>

      {/* Students Grid */}
      <div className="mt-8">
        {loading ? (
          <CardSkeleton count={6} />
        ) : students.length === 0 ? (
          <EmptyState
            title="No teammates match your search"
            description="Try adjusting the skill, department, or college filter."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {students.map((st) => {
                const targetId = st.user?._id || st.user;
                return (
                  <div key={st._id} className="card-surface flex flex-col p-6">
                    <div className="flex items-start gap-4">
                      {st.profilePicture?.url ? (
                        <img
                          src={resolveMediaUrl(st.profilePicture.url)}
                          alt={st.fullName}
                          className="h-14 w-14 border border-zinc-700 object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-blue-500 bg-blue-600 text-lg font-bold text-white">
                          {st.fullName?.charAt(0) || 'S'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-bold text-white">{st.fullName}</h3>
                        <p className="truncate text-xs text-zinc-400">{st.collegeName}</p>
                        <p className="truncate text-xs font-medium text-blue-400">
                          {st.department} · {st.academicYear}
                        </p>
                      </div>
                    </div>

                    {st.bio && (
                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                        {st.bio}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(st.technicalSkills || []).slice(0, 5).map((sk) => (
                        <span
                          key={sk}
                          className="border border-zinc-800 bg-black px-2 py-0.5 text-[11px] font-medium text-emerald-400"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>

                    {user?.role === 'STUDENT' && st.complementarySkills?.length > 0 && (
                      <p className="mt-3 text-[11px] font-medium text-emerald-400">
                        Complementary: {st.complementarySkills.join(', ')}
                      </p>
                    )}

                    <div className="mt-auto pt-5">
                      <div className="mb-3 flex items-center justify-between border-t border-zinc-800 pt-3 text-xs text-zinc-400">
                        <span>{st.activeProjectsCount || 0} active project(s)</span>
                        {st.githubUrl && (
                          <a
                            href={st.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-blue-400 hover:underline"
                          >
                            GitHub
                          </a>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Link
                          to={`/portfolio/${st.portfolioSlug || targetId}`}
                          className="btn-secondary flex-1 py-2 text-xs"
                        >
                          View Profile
                        </Link>
                        {user?.role === 'STUDENT' && (
                          <button
                            type="button"
                            onClick={() => setInviteTarget(st)}
                            className="btn-primary flex-1 py-2 text-xs"
                          >
                            Invite
                          </button>
                        )}
                        {user?.role === 'ORGANIZATION' && (
                          <button
                            type="button"
                            onClick={() => handleToggleShortlist(targetId)}
                            className={`flex-1 py-2 text-xs font-semibold ${
                              shortlistedIds.has(targetId) ? 'btn-secondary' : 'btn-primary'
                            }`}
                          >
                            {shortlistedIds.has(targetId) ? 'Shortlisted' : 'Shortlist'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
          </>
        )}
      </div>

      {/* Invitation Modal */}
      {inviteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSendInvite}
            className="w-full max-w-md space-y-4 border border-zinc-700 bg-zinc-950 p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-white">
              Invite {inviteTarget.fullName} to Collaborate
            </h3>

            {myTeams.length === 0 ? (
              <div className="border border-amber-500/50 bg-amber-950 p-4 text-sm text-amber-300">
                You need to create a team first before sending team invitations.{' '}
                <Link to="/student/teams" className="font-bold underline">
                  Go to Teams
                </Link>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                    Select Your Team
                  </label>
                  <select
                    value={inviteTeamId}
                    onChange={(e) => setInviteTeamId(e.target.value)}
                    className="input-field"
                    required
                  >
                    {myTeams.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.members.length}/{t.maxSize})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                    Proposed Role
                  </label>
                  <select
                    value={proposedRole}
                    onChange={(e) => setProposedRole(e.target.value)}
                    className="input-field"
                  >
                    {TEAM_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                    Invitation Message
                  </label>
                  <textarea
                    rows={3}
                    value={inviteMessage}
                    onChange={(e) => setInviteMessage(e.target.value)}
                    placeholder="Hi! We'd love to have you build with our team..."
                    className="input-field"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              {myTeams.length > 0 && (
                <button type="submit" disabled={sendingInvite} className="btn-primary">
                  {sendingInvite ? 'Sending...' : 'Send Invitation'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
