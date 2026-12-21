import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collaborationService } from '../../services/collaborationService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { downloadCsv } from '../../utils/csvExport';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function ProjectApplicantsPage() {
  const { id: projectId } = useParams();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [applications, setApplications] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [interviewOpenId, setInterviewOpenId] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    scheduledAt: '',
    meetingUrl: '',
    notes: '',
  });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await collaborationService.getProjectApplications(projectId);
      setProject(res.data?.project);
      setApplications(res.data?.applications || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [projectId]);

  const handleDecision = async (appId, status) => {
    try {
      await collaborationService.reviewApplication(appId, {
        status,
        selectionNotes: notesMap[appId] || '',
      });
      toast.success(`Application marked as ${status}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleScheduleInterview = async (e, appId) => {
    e.preventDefault();
    try {
      await collaborationService.scheduleInterview(appId, interviewForm);
      toast.success('Interview / kickoff call scheduled and applicant notified!');
      setInterviewOpenId(null);
      setInterviewForm({ scheduledAt: '', meetingUrl: '', notes: '' });
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `applicants-${project?.title || projectId}`,
      ['Applicant', 'Email', 'Type', 'Status', 'Skills', 'GitHub', 'Applied Date'],
      applications.map((a) => [
        a.applicant?.name || '',
        a.applicant?.email || '',
        a.applicationType,
        a.status,
        (a.relevantSkills || []).join('; '),
        a.githubProfile || '',
        formatDate(a.createdAt),
      ])
    );
  };

  if (loading) return <PageLoader label="Loading applicants..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to={`/projects/${projectId}`}
            className="mb-2 inline-block text-xs font-semibold text-blue-400 hover:underline"
          >
            Back to Project
          </Link>
          <h1 className="text-2xl font-extrabold text-white">
            Applicants — {project?.title}
          </h1>
          <p className="text-sm text-zinc-400">
            {project?.availablePositions} / {project?.requiredTeamSize} spots remaining
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {applications.length > 0 && (
            <button type="button" onClick={handleExportCsv} className="btn-secondary">
              Export CSV
            </button>
          )}
          <Link to={`/workspace/${projectId}`} className="btn-secondary">
            Open Workspace
          </Link>
        </div>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No Applicants Yet"
          description="Students who apply to this project will appear here for review."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app._id} className="card-surface p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row">
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/portfolio/${app.applicantProfile?.portfolioSlug || app.applicant?._id}`}
                      className="text-lg font-bold text-white hover:text-blue-400"
                    >
                      {app.applicant?.name}
                    </Link>
                    <StatusBadge status={app.status} />
                    <span className="border border-blue-500/40 bg-black px-2.5 py-0.5 text-xs font-semibold text-blue-400">
                      {app.applicationType}
                      {app.team ? ` · ${app.team.name} (${app.team.members?.length} members)` : ''}
                    </span>
                  </div>

                  {app.applicantProfile && (
                    <p className="text-xs text-zinc-400">
                      {app.applicantProfile.collegeName} · {app.applicantProfile.department} (
                      {app.applicantProfile.academicYear})
                    </p>
                  )}

                  <p className="mt-2 whitespace-pre-line text-sm text-zinc-300">
                    {app.coverLetter}
                  </p>

                  {app.screeningAnswers?.length > 0 && (
                    <div className="mt-3 space-y-2 border border-zinc-800 bg-black p-3">
                      <p className="text-[11px] font-bold uppercase text-emerald-400">
                        Screening Responses
                      </p>
                      {app.screeningAnswers.map((sa, i) => (
                        <div key={i} className="text-xs">
                          <p className="font-semibold text-zinc-300">Q: {sa.question}</p>
                          <p className="text-zinc-400">A: {sa.answer}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {app.interviewSchedule?.scheduledAt && (
                    <div className="mt-2 border border-blue-500/40 bg-blue-950/30 p-3 text-xs text-blue-300">
                      Scheduled Meeting: {new Date(app.interviewSchedule.scheduledAt).toLocaleString()} ·{' '}
                      <a
                        href={app.interviewSchedule.meetingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold underline"
                      >
                        Join Link
                      </a>
                    </div>
                  )}

                  {app.relevantSkills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {app.relevantSkills.map((sk) => (
                        <span
                          key={sk}
                          className="border border-zinc-800 bg-black px-2 py-0.5 text-xs font-medium text-emerald-400"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-4 pt-2 text-xs">
                    {app.githubProfile && (
                      <a
                        href={app.githubProfile}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-blue-400 hover:underline"
                      >
                        GitHub
                      </a>
                    )}
                    {app.portfolioUrl && (
                      <a
                        href={app.portfolioUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-emerald-400 hover:underline"
                      >
                        Portfolio
                      </a>
                    )}
                    <span className="text-zinc-500">Applied {formatDate(app.createdAt)}</span>
                  </div>
                </div>

                {['PENDING', 'UNDER_REVIEW'].includes(app.status) && (
                  <div className="flex w-full flex-col gap-2.5 lg:w-72">
                    <textarea
                      rows={2}
                      placeholder="Selection notes (optional)..."
                      value={notesMap[app._id] || ''}
                      onChange={(e) => setNotesMap({ ...notesMap, [app._id]: e.target.value })}
                      className="input-field text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecision(app._id, 'ACCEPTED')}
                        className="btn-primary flex-1 py-2 text-xs"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(app._id, 'REJECTED')}
                        className="btn-danger flex-1 py-2 text-xs"
                      >
                        Reject
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setInterviewOpenId(interviewOpenId === app._id ? null : app._id)
                      }
                      className="btn-secondary w-full py-1.5 text-xs"
                    >
                      {interviewOpenId === app._id ? 'Close Scheduler' : 'Schedule Interview / Call'}
                    </button>
                    {interviewOpenId === app._id && (
                      <form
                        onSubmit={(e) => handleScheduleInterview(e, app._id)}
                        className="space-y-2 border border-zinc-800 bg-black p-3"
                      >
                        <input
                          type="datetime-local"
                          required
                          value={interviewForm.scheduledAt}
                          onChange={(e) =>
                            setInterviewForm({ ...interviewForm, scheduledAt: e.target.value })
                          }
                          className="input-field py-1 text-xs"
                        />
                        <input
                          type="url"
                          required
                          placeholder="Meeting URL (Meet/Zoom)"
                          value={interviewForm.meetingUrl}
                          onChange={(e) =>
                            setInterviewForm({ ...interviewForm, meetingUrl: e.target.value })
                          }
                          className="input-field py-1 text-xs"
                        />
                        <input
                          placeholder="Notes (optional)"
                          value={interviewForm.notes}
                          onChange={(e) =>
                            setInterviewForm({ ...interviewForm, notes: e.target.value })
                          }
                          className="input-field py-1 text-xs"
                        />
                        <button type="submit" className="btn-primary w-full py-1.5 text-xs">
                          Send Meeting Invite
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
