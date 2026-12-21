import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { collaborationService } from '../../services/collaborationService';
import { workspaceService } from '../../services/workspaceService';
import { addonsService } from '../../services/addonsService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRelativeTime, parseCommaList, parseGithubRepo, resolveMediaUrl } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [myApplication, setMyApplication] = useState(null);
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  const [applyOpen, setApplyOpen] = useState(false);
  const [applicationType, setApplicationType] = useState('INDIVIDUAL');
  const [teamId, setTeamId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [githubProfile, setGithubProfile] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [screeningAnswers, setScreeningAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  const [qaMessages, setQaMessages] = useState([]);
  const [qaInput, setQaInput] = useState('');
  const [replyParentId, setReplyParentId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const loadDetail = async () => {
    setLoading(true);
    try {
      const [res, qaRes] = await Promise.all([
        projectService.getProjectById(id),
        addonsService.getProjectQA(id).catch(() => ({ data: { messages: [] } })),
      ]);
      setProject(res.data.project);
      setMyApplication(res.data.myApplication || null);
      setQaMessages(qaRes.data?.messages || []);

      if (user?.role === 'STUDENT') {
        const teamsRes = await collaborationService.getMyTeams();
        const ledTeams = (teamsRes.data?.teams || []).filter(
          (t) => t.leader?._id === user._id || t.leader === user._id
        );
        setMyTeams(ledTeams);
        if (ledTeams.length > 0) setTeamId(ledTeams[0]._id);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Project could not be loaded.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id, user?._id]);

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to bookmark projects.');
      return;
    }
    try {
      const res = await projectService.toggleBookmark(project._id);
      setProject((prev) => ({
        ...prev,
        isBookmarked: res.data.isBookmarked,
        bookmarksCount: res.data.bookmarksCount,
      }));
      toast.success(res.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formattedAnswers = (project.screeningQuestions || []).map((q, idx) => ({
        question: q,
        answer: (screeningAnswers[idx] || '').trim(),
      }));
      const res = await collaborationService.applyToProject({
        projectId: project._id,
        applicationType,
        teamId: applicationType === 'TEAM' ? teamId : null,
        coverLetter,
        relevantSkills: parseCommaList(skillsInput),
        githubProfile,
        portfolioUrl,
        screeningAnswers: formattedAnswers,
      });
      setMyApplication(res.data.application);
      setApplyOpen(false);
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit application'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    try {
      await workspaceService.createReport({
        targetType: 'PROJECT',
        targetId: project._id,
        reason: reportReason,
        details: reportDetails,
      });
      toast.success('Report submitted to administrators.');
      setReportOpen(false);
      setReportReason('');
      setReportDetails('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const refreshQA = async () => {
    const qaRes = await addonsService.getProjectQA(id);
    setQaMessages(qaRes.data?.messages || []);
  };

  const handlePostQuestion = async (e) => {
    e.preventDefault();
    if (!qaInput.trim()) return;
    try {
      await addonsService.postProjectQA(project._id, { content: qaInput });
      setQaInput('');
      await refreshQA();
      toast.success('Question posted!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handlePostReply = async (e, parentId) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      await addonsService.postProjectQA(project._id, {
        content: replyText,
        parentMessageId: parentId,
      });
      setReplyParentId(null);
      setReplyText('');
      await refreshQA();
      toast.success('Reply posted!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleTogglePin = async (msgId) => {
    try {
      await addonsService.togglePinMessage(msgId);
      await refreshQA();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteQA = async (msgId) => {
    try {
      await addonsService.deleteMessage(msgId);
      await refreshQA();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading project details..." />;
  if (!project) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-white">Project Not Found</h2>
        <Link to="/projects" className="btn-primary mt-4">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const isOwner = user && (project.owner?._id === user._id || project.owner === user._id);
  const ownerName =
    project.ownerProfile?.organizationName ||
    project.ownerProfile?.fullName ||
    project.owner?.name;

  const canApply =
    user?.role === 'STUDENT' &&
    !isOwner &&
    project.status === 'OPEN' &&
    project.availablePositions > 0 &&
    !myApplication;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="btn-secondary mb-5 px-3 py-1.5 text-xs"
      >
        Back
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Project Content */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card-surface overflow-hidden">
            {project.banner?.url ? (
              <img
                src={resolveMediaUrl(project.banner.url)}
                alt={project.title}
                className="h-56 w-full object-cover"
              />
            ) : (
              <div className="flex h-40 items-end border-b border-zinc-800 bg-gradient-to-r from-black via-blue-950 to-emerald-950 p-6 text-white">
                <span className="border border-blue-500/50 bg-black/80 px-3 py-1 text-xs font-semibold text-blue-300">
                  {project.category} · {project.projectType}
                </span>
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <StatusBadge status={project.status} />
                <div className="flex items-center gap-2">
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={handleBookmark}
                      className={`btn-secondary py-2 text-xs ${
                        project.isBookmarked ? 'bg-emerald-500 text-black' : ''
                      }`}
                    >
                      {project.isBookmarked ? 'Bookmarked' : 'Bookmark'} ({project.bookmarksCount})
                    </button>
                  )}
                  {isAuthenticated && !isOwner && (
                    <button
                      type="button"
                      onClick={() => setReportOpen((v) => !v)}
                      className="btn-danger py-2 text-xs"
                    >
                      Report
                    </button>
                  )}
                </div>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
                {project.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-zinc-400">
                <span className="font-semibold text-blue-400">
                  {project.ownerRole === 'ORGANIZATION' ? (
                    <Link
                      to={`/organizations/${project.owner?._id || project.owner}`}
                      className="hover:underline"
                    >
                      {ownerName}
                      {project.ownerProfile?.isVerified ? ' (Verified)' : ''}
                    </Link>
                  ) : (
                    <Link
                      to={`/portfolio/${project.owner?._id || project.owner}`}
                      className="hover:underline"
                    >
                      {ownerName}
                    </Link>
                  )}
                </span>
                <span>·</span>
                <span>{project.experienceLevel} Level</span>
                <span>·</span>
                <span>{project.applicantsCount} Applicants</span>
              </div>

              <div className="mt-6 border-t border-zinc-800 pt-6">
                <h2 className="text-base font-bold text-white">Project Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                  {project.description}
                </p>
              </div>

              {project.objectives?.length > 0 && (
                <div className="mt-6 border-t border-zinc-800 pt-6">
                  <h2 className="text-base font-bold text-white">Key Objectives</h2>
                  <ul className="mt-3 space-y-2">
                    {project.objectives.map((obj, idx) => (
                      <li key={idx} className="border-l-2 border-emerald-500 pl-3 text-sm text-zinc-300">
                        {obj}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 border-t border-zinc-800 pt-6">
                <h2 className="text-base font-bold text-white">Required Skills & Stack</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.requiredSkills.map((skill) => (
                    <span
                      key={skill}
                      className="border border-emerald-600/50 bg-black px-3 py-1.5 text-xs font-semibold text-emerald-400"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {project.githubRepoUrl && (() => {
                const gh = parseGithubRepo(project.githubRepoUrl);
                return (
                  <div className="mt-6 border border-zinc-800 bg-black p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase text-emerald-400">
                          GitHub Repository
                        </p>
                        <p className="text-sm font-bold text-white">
                          {gh ? gh.fullName : project.githubRepoUrl}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <a
                          href={project.githubRepoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Code
                        </a>
                        {gh && (
                          <>
                            <a
                              href={gh.issuesUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-secondary px-3 py-1.5 text-xs"
                            >
                              Issues
                            </a>
                            <a
                              href={gh.pullsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-secondary px-3 py-1.5 text-xs"
                            >
                              Pull Requests
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Report Form */}
          {reportOpen && (
            <form onSubmit={handleReport} className="card-surface space-y-4 p-6">
              <h3 className="text-base font-bold text-white">Report This Project</h3>
              <input
                type="text"
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Reason (e.g. Spam, misleading requirements, policy violation)"
                className="input-field"
              />
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Additional details for administrators..."
                className="input-field"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-danger">
                  Submit Report
                </button>
              </div>
            </form>
          )}

          {/* Application Form Drawer */}
          {applyOpen && (
            <form onSubmit={handleApply} className="card-surface space-y-4 p-6 sm:p-8">
              <h3 className="text-lg font-bold text-white">Apply to {project.title}</h3>

              {project.participationType === 'Both' && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setApplicationType('INDIVIDUAL')}
                    className={`border p-3 text-sm font-semibold ${
                      applicationType === 'INDIVIDUAL'
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-zinc-700 bg-black text-zinc-300'
                    }`}
                  >
                    Individual Application
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplicationType('TEAM')}
                    className={`border p-3 text-sm font-semibold ${
                      applicationType === 'TEAM'
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-zinc-700 bg-black text-zinc-300'
                    }`}
                  >
                    Team Application
                  </button>
                </div>
              )}

              {(applicationType === 'TEAM' || project.participationType === 'Team') && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                    Select Your Team
                  </label>
                  {myTeams.length === 0 ? (
                    <p className="border border-amber-500/50 bg-amber-950 p-3 text-xs text-amber-300">
                      You do not lead any teams yet.{' '}
                      <Link to="/student/teams" className="font-bold underline">
                        Create a team first
                      </Link>
                      .
                    </p>
                  ) : (
                    <select
                      value={teamId}
                      onChange={(e) => setTeamId(e.target.value)}
                      className="input-field"
                      required
                    >
                      {myTeams.map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.name} ({t.members.length} members)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Cover Letter *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={20}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Explain why you or your team are a great fit and how you plan to contribute..."
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Relevant Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="React.js, Node.js, MongoDB"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                    GitHub Profile URL
                  </label>
                  <input
                    type="url"
                    value={githubProfile}
                    onChange={(e) => setGithubProfile(e.target.value)}
                    placeholder="https://github.com/username"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                    Portfolio URL
                  </label>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://yourportfolio.dev"
                    className="input-field"
                  />
                </div>
              </div>

              {project.screeningQuestions?.length > 0 && (
                <div className="space-y-3 border-t border-zinc-800 pt-4">
                  <p className="text-xs font-bold uppercase text-emerald-400">
                    Screening Questions
                  </p>
                  {project.screeningQuestions.map((q, idx) => (
                    <div key={idx}>
                      <label className="mb-1 block text-xs font-medium text-zinc-300">
                        {q}
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={screeningAnswers[idx] || ''}
                        onChange={(e) =>
                          setScreeningAnswers({ ...screeningAnswers, [idx]: e.target.value })
                        }
                        placeholder="Your answer..."
                        className="input-field text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          )}

          {/* Public Project Q&A */}
          <div className="card-surface p-6 sm:p-8">
            <h2 className="text-lg font-bold text-white">Project Q&A Discussion</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Ask clarifying questions about scope, tech stack, or expectations before applying.
            </p>

            {isAuthenticated ? (
              <form onSubmit={handlePostQuestion} className="mt-4 flex gap-2">
                <input
                  type="text"
                  required
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  placeholder="Ask a question to the project owner..."
                  className="input-field flex-1"
                />
                <button type="submit" className="btn-primary shrink-0">
                  Ask
                </button>
              </form>
            ) : (
              <p className="mt-4 border border-zinc-800 bg-black p-3 text-xs text-zinc-400">
                <Link to="/login" className="font-bold text-blue-400 hover:underline">
                  Sign in
                </Link>{' '}
                to ask a question or reply.
              </p>
            )}

            <div className="mt-5 space-y-4">
              {qaMessages.filter((m) => !m.parentMessage).length === 0 ? (
                <p className="text-sm text-zinc-500">No questions asked yet.</p>
              ) : (
                qaMessages
                  .filter((m) => !m.parentMessage)
                  .map((q) => {
                    const replies = qaMessages.filter((r) => r.parentMessage === q._id);
                    const canDelete =
                      user &&
                      (user._id === q.author?._id || isOwner || user.role === 'ADMIN');
                    return (
                      <div key={q._id} className="border border-zinc-800 bg-black p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-white">{q.author?.name}</span>
                            <span className="text-zinc-500">
                              {formatRelativeTime(q.createdAt)}
                            </span>
                            {q.isPinned && (
                              <span className="border border-emerald-500 bg-emerald-950 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-400">
                                Pinned
                              </span>
                            )}
                          </div>
                          <div className="flex gap-2 text-xs">
                            {isAuthenticated && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyParentId(replyParentId === q._id ? null : q._id)
                                }
                                className="font-semibold text-blue-400 hover:underline"
                              >
                                Reply
                              </button>
                            )}
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => handleTogglePin(q._id)}
                                className="font-semibold text-emerald-400 hover:underline"
                              >
                                {q.isPinned ? 'Unpin' : 'Pin'}
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteQA(q._id)}
                                className="font-semibold text-rose-400 hover:underline"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-2 text-sm text-zinc-200">{q.content}</p>

                        {replies.length > 0 && (
                          <div className="mt-3 space-y-2 border-l-2 border-blue-600 pl-4">
                            {replies.map((rep) => (
                              <div key={rep._id} className="bg-zinc-950 p-2.5 text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-emerald-400">
                                    {rep.author?.name}
                                  </span>
                                  <span className="text-zinc-500">
                                    {formatRelativeTime(rep.createdAt)}
                                  </span>
                                </div>
                                <p className="mt-1 text-zinc-300">{rep.content}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {replyParentId === q._id && (
                          <form
                            onSubmit={(e) => handlePostReply(e, q._id)}
                            className="mt-3 flex gap-2"
                          >
                            <input
                              type="text"
                              required
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Write a reply..."
                              className="input-field py-1.5 text-xs"
                            />
                            <button type="submit" className="btn-primary py-1.5 text-xs">
                              Send
                            </button>
                          </form>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar Metadata & CTA */}
        <div className="space-y-6">
          <div className="card-surface p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400">
              Project Summary
            </h3>

            <dl className="mt-4 space-y-3.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-zinc-400">Available Spots</dt>
                <dd className="font-bold text-emerald-400">
                  {project.availablePositions} / {project.requiredTeamSize}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-zinc-400">Duration</dt>
                <dd className="font-semibold text-white">{project.duration}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-zinc-400">Deadline</dt>
                <dd className="font-semibold text-white">
                  {formatDate(project.applicationDeadline)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-zinc-400">Work Mode</dt>
                <dd className="font-semibold text-white">
                  {project.workMode} ({project.location})
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-zinc-400">Participation</dt>
                <dd className="font-semibold text-white">{project.participationType}</dd>
              </div>
            </dl>

            <div className="mt-6 space-y-3 border-t border-zinc-800 pt-5">
              {isOwner ? (
                <>
                  <Link to={`/workspace/${project._id}`} className="btn-primary w-full">
                    Open Workspace
                  </Link>
                  <Link
                    to={`/projects/${project._id}/applicants`}
                    className="btn-secondary w-full"
                  >
                    View Applicants ({project.applicantsCount})
                  </Link>
                  <Link to={`/projects/${project._id}/edit`} className="btn-secondary w-full">
                    Edit Project
                  </Link>
                </>
              ) : myApplication ? (
                <div className="space-y-3">
                  <div className="border border-blue-500/50 bg-blue-950/40 p-3.5 text-center">
                    <p className="text-xs font-semibold text-blue-300">Application Status</p>
                    <div className="mt-1">
                      <StatusBadge status={myApplication.status} />
                    </div>
                  </div>
                  {myApplication.status === 'ACCEPTED' && (
                    <Link to={`/workspace/${project._id}`} className="btn-primary w-full">
                      Open Project Workspace
                    </Link>
                  )}
                </div>
              ) : canApply ? (
                <button
                  type="button"
                  onClick={() => {
                    if (project.participationType === 'Team') setApplicationType('TEAM');
                    setApplyOpen(true);
                  }}
                  className="btn-primary w-full"
                >
                  Apply Now
                </button>
              ) : !isAuthenticated ? (
                <Link to="/login" className="btn-primary w-full">
                  Sign In to Apply
                </Link>
              ) : (
                <p className="border border-zinc-800 bg-black p-3 text-center text-xs font-medium text-zinc-400">
                  {user?.role !== 'STUDENT'
                    ? 'Only student accounts can apply to projects.'
                    : 'Applications are currently closed for this project.'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
