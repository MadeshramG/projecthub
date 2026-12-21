import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { workspaceService } from '../../services/workspaceService';
import { addonsService } from '../../services/addonsService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRelativeTime, parseGithubRepo, resolveMediaUrl } from '../../utils/formatters';
import { downloadCsv } from '../../utils/csvExport';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function ProjectWorkspacePage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('overview');
  const [workspace, setWorkspace] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [taskMetrics, setTaskMetrics] = useState(null);
  const [health, setHealth] = useState(null);
  const [activityFeed, setActivityFeed] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);

  const [updateText, setUpdateText] = useState('');
  const [repoUrlInput, setRepoUrlInput] = useState('');

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'Medium',
    deadline: '',
  });

  const [msForm, setMsForm] = useState({
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });
  const [editingMsId, setEditingMsId] = useState(null);

  const [msSubmitId, setMsSubmitId] = useState(null);
  const [msSubmitNotes, setMsSubmitNotes] = useState('');
  const [msSubmitFiles, setMsSubmitFiles] = useState([]);
  const [msFeedbackMap, setMsFeedbackMap] = useState({});

  const [subForm, setSubForm] = useState({
    summary: '',
    githubRepoUrl: '',
    liveUrl: '',
    documentationUrl: '',
    completionNotes: '',
    screenshots: [],
    supportingFiles: [],
  });
  const [submittingFinal, setSubmittingFinal] = useState(false);
  const [subFeedbackMap, setSubFeedbackMap] = useState({});

  const [reviewForm, setReviewForm] = useState({
    reviewedUserId: '',
    rating: 5,
    feedback: '',
  });

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const res = await workspaceService.getWorkspaceDetail(projectId);
      setWorkspace(res.data.workspace);
      setMilestones(res.data.milestones || []);
      setTasks(res.data.tasks || []);
      setSubmissions(res.data.submissions || []);
      setTaskMetrics(res.data.taskMetrics || null);
      setHealth(res.data.health || null);
      setActivityFeed(res.data.activityFeed || []);
      setPermissions(res.data.permissions || {});
      if (res.data.workspace?._id) {
        const chatRes = await addonsService
          .getWorkspaceChat(res.data.workspace._id)
          .catch(() => ({ data: { messages: [] } }));
        setChatMessages(chatRes.data?.messages || []);
      }
      setRepoUrlInput(res.data.workspace?.githubRepoUrl || '');
      setSubForm((prev) => ({
        ...prev,
        githubRepoUrl: res.data.workspace?.githubRepoUrl || prev.githubRepoUrl,
      }));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Workspace access denied or not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [projectId]);

  const handleSaveWorkspaceSettings = async (newStatus) => {
    try {
      const res = await workspaceService.updateWorkspace(workspace._id, {
        status: newStatus || workspace.status,
        githubRepoUrl: repoUrlInput,
      });
      setWorkspace(res.data.workspace);
      toast.success('Workspace updated!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (!updateText.trim()) return;
    try {
      const res = await workspaceService.addUpdate(workspace._id, updateText);
      setWorkspace((prev) => ({ ...prev, updates: res.data.updates }));
      setUpdateText('');
      toast.success('Update posted.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleUploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await workspaceService.uploadAttachment(workspace._id, file);
      setWorkspace((prev) => ({ ...prev, attachments: res.data.attachments }));
      toast.success('Attachment uploaded!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const res = await workspaceService.createTask({
        workspaceId: workspace._id,
        ...taskForm,
        assignedTo: taskForm.assignedTo || null,
        deadline: taskForm.deadline || null,
      });
      setTasks((prev) => [res.data.task, ...prev]);
      setWorkspace((prev) => ({ ...prev, progressPercentage: res.data.progressPercentage }));
      setTaskForm({ title: '', description: '', assignedTo: '', priority: 'Medium', deadline: '' });
      toast.success('Task created!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      const res = await workspaceService.updateTask(taskId, { status });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
      setWorkspace((prev) => ({ ...prev, progressPercentage: res.data.progressPercentage }));
      toast.success(`Task marked as ${status}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const res = await workspaceService.deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      setWorkspace((prev) => ({ ...prev, progressPercentage: res.data.progressPercentage }));
      toast.success('Task deleted.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    try {
      if (editingMsId) {
        const res = await workspaceService.updateMilestone(editingMsId, msForm);
        setMilestones((prev) => prev.map((m) => (m._id === editingMsId ? res.data.milestone : m)));
        setWorkspace((prev) => ({ ...prev, progressPercentage: res.data.progressPercentage }));
        setEditingMsId(null);
        toast.success('Milestone updated!');
      } else {
        const res = await workspaceService.createMilestone({
          workspaceId: workspace._id,
          ...msForm,
        });
        setMilestones((prev) => [...prev, res.data.milestone]);
        setWorkspace((prev) => ({ ...prev, progressPercentage: res.data.progressPercentage }));
        toast.success('Milestone created!');
      }
      setMsForm({
        title: '',
        description: '',
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteMilestone = async (msId) => {
    try {
      const res = await workspaceService.deleteMilestone(msId);
      setMilestones((prev) => prev.filter((m) => m._id !== msId));
      setWorkspace((prev) => ({ ...prev, progressPercentage: res.data.progressPercentage }));
      toast.success('Milestone deleted.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSubmitMilestone = async (e) => {
    e.preventDefault();
    try {
      const res = await workspaceService.submitMilestone(msSubmitId, {
        submissionNotes: msSubmitNotes,
        files: msSubmitFiles,
      });
      setMilestones((prev) => prev.map((m) => (m._id === msSubmitId ? res.data.milestone : m)));
      setMsSubmitId(null);
      setMsSubmitNotes('');
      setMsSubmitFiles([]);
      toast.success('Milestone submitted for review!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleReviewMilestone = async (msId, decision) => {
    try {
      const res = await workspaceService.reviewMilestone(msId, {
        decision,
        reviewFeedback: msFeedbackMap[msId] || '',
      });
      setMilestones((prev) => prev.map((m) => (m._id === msId ? res.data.milestone : m)));
      setWorkspace((prev) => ({ ...prev, progressPercentage: res.data.progressPercentage }));
      toast.success(`Milestone ${decision.toLowerCase()}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCreateSubmission = async (e) => {
    e.preventDefault();
    setSubmittingFinal(true);
    try {
      const res = await workspaceService.createSubmission({
        projectId: workspace.project._id,
        ...subForm,
      });
      setSubmissions((prev) => [res.data.submission, ...prev]);
      toast.success('Final project submitted for owner review!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmittingFinal(false);
    }
  };

  const handleReviewSubmission = async (subId, decision) => {
    try {
      await workspaceService.reviewSubmission(subId, {
        decision,
        ownerFeedback: subFeedbackMap[subId] || '',
      });
      toast.success(`Submission marked as ${decision}.`);
      loadWorkspace();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      await workspaceService.createReview({
        projectId: workspace.project._id,
        reviewedUserId: reviewForm.reviewedUserId,
        rating: Number(reviewForm.rating),
        feedback: reviewForm.feedback,
      });
      toast.success('Review submitted!');
      setReviewForm({ reviewedUserId: '', rating: 5, feedback: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    try {
      const res = await addonsService.postWorkspaceChat(workspace._id, chatInput);
      setChatMessages((prev) => [...prev, res.data.message]);
      setChatInput('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Opening project workspace..." />;
  if (!workspace) {
    return (
      <div className="card-surface p-10 text-center">
        <h2 className="text-xl font-bold text-white">Workspace Unavailable</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Only accepted project participants and the project owner can access this workspace.
        </p>
        <Link to="/projects" className="btn-primary mt-5">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const allParticipants = [
    { user: workspace.owner, role: 'Project Owner' },
    ...(workspace.members || []),
  ];
  const reviewableParticipants = allParticipants.filter(
    (p) => p.user?._id && p.user._id !== user?._id
  );

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="card-surface p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="border border-blue-500/50 bg-blue-950 px-2.5 py-1 text-xs font-bold text-blue-300">
                Workspace
              </span>
              <StatusBadge status={workspace.status} />
              {health && (
                <span
                  className={`border px-2.5 py-0.5 text-xs font-bold ${
                    health.status === 'On Track'
                      ? 'border-emerald-500 bg-emerald-950 text-emerald-400'
                      : health.status === 'At Risk'
                        ? 'border-amber-500 bg-amber-950 text-amber-300'
                        : 'border-rose-500 bg-rose-950 text-rose-300'
                  }`}
                >
                  Health: {health.status}
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-white">
              {workspace.project?.title}
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Owner: {workspace.owner?.name} · Deadline{' '}
              {formatDate(workspace.project?.applicationDeadline)}
            </p>
          </div>

          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
              <span>Completion Progress</span>
              <span className="text-emerald-400">{workspace.progressPercentage || 0}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden bg-zinc-800">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all"
                style={{ width: `${workspace.progressPercentage || 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {[
          { key: 'overview', label: 'Overview & Updates' },
          { key: 'tasks', label: `Tasks (${tasks.length})` },
          { key: 'milestones', label: `Milestones (${milestones.length})` },
          { key: 'chat', label: `Team Chat (${chatMessages.length})` },
          { key: 'submissions', label: `Submissions (${submissions.length})` },
          { key: 'reviews', label: 'Reviews & Feedback' },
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

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="card-surface p-6">
              <h2 className="text-base font-bold text-white">Project Brief</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                {workspace.project?.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-800 pt-4">
                <span className="text-xs font-bold uppercase text-zinc-400">GitHub:</span>
                {permissions.canManageMilestones ? (
                  <div className="flex flex-1 gap-2">
                    <input
                      type="url"
                      value={repoUrlInput}
                      onChange={(e) => setRepoUrlInput(e.target.value)}
                      placeholder="https://github.com/team/project-repo"
                      className="input-field py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveWorkspaceSettings()}
                      className="btn-secondary py-2 text-xs"
                    >
                      Save Repo
                    </button>
                  </div>
                ) : workspace.githubRepoUrl ? (
                  (() => {
                    const gh = parseGithubRepo(workspace.githubRepoUrl);
                    return (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <a
                          href={workspace.githubRepoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-blue-400 hover:underline"
                        >
                          {gh ? gh.fullName : workspace.githubRepoUrl}
                        </a>
                        {gh && (
                          <>
                            <a
                              href={gh.issuesUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="border border-zinc-700 px-2 py-0.5 text-emerald-400 hover:underline"
                            >
                              Issues
                            </a>
                            <a
                              href={gh.pullsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="border border-zinc-700 px-2 py-0.5 text-emerald-400 hover:underline"
                            >
                              PRs
                            </a>
                          </>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <span className="text-xs text-zinc-500">No GitHub repository linked yet.</span>
                )}
              </div>
            </div>

            {/* Updates Feed */}
            <div className="card-surface p-6">
              <h2 className="text-base font-bold text-white">Project Updates</h2>
              <form onSubmit={handlePostUpdate} className="mt-3 flex gap-2">
                <input
                  value={updateText}
                  onChange={(e) => setUpdateText(e.target.value)}
                  placeholder="Share a sprint update or blocker with the team..."
                  className="input-field"
                />
                <button type="submit" className="btn-primary shrink-0">
                  Post
                </button>
              </form>

              <div className="mt-5 space-y-3">
                {(workspace.updates || []).length === 0 ? (
                  <p className="text-sm text-zinc-400">No updates posted yet.</p>
                ) : (
                  workspace.updates.map((u) => (
                    <div key={u._id} className="border border-zinc-800 bg-black p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-blue-400">{u.author?.name}</span>
                        <span className="text-zinc-500">{formatRelativeTime(u.createdAt)}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-zinc-300">{u.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {taskMetrics?.byStatus && (
              <div className="card-surface p-6">
                <h2 className="text-base font-bold text-white">Sprint Task Velocity Breakdown</h2>
                <div className="mt-4 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={taskMetrics.byStatus}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                      <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#09090B',
                          borderColor: '#27272A',
                          color: '#F4F4F5',
                        }}
                      />
                      <Bar dataKey="count" fill="#10B981" name="Tasks" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {activityFeed.length > 0 && (
              <div className="card-surface p-6">
                <h2 className="text-base font-bold text-white">Workspace Activity Timeline</h2>
                <ul className="mt-4 space-y-2.5">
                  {activityFeed.slice(0, 10).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between border border-zinc-800 bg-black px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="mr-2 border border-blue-500/40 bg-blue-950 px-1.5 py-0.5 text-[10px] font-bold text-blue-300">
                          {item.type}
                        </span>
                        <span className="font-semibold text-white">{item.actor}: </span>
                        <span className="text-zinc-300">{item.summary}</span>
                      </div>
                      <span className="shrink-0 text-zinc-500">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column: Team & Attachments */}
          <div className="space-y-6">
            {(permissions.isOwner || permissions.isAdmin) && (
              <div className="card-surface p-5">
                <label className="mb-2 block text-xs font-bold uppercase text-zinc-400">
                  Workspace Status
                </label>
                <select
                  value={workspace.status}
                  onChange={(e) => handleSaveWorkspaceSettings(e.target.value)}
                  className="input-field"
                >
                  {['Not Started', 'In Progress', 'Under Review', 'Completed', 'Cancelled'].map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>
            )}

            <div className="card-surface p-5">
              <h3 className="text-sm font-bold text-white">
                Participants ({allParticipants.length})
              </h3>
              <ul className="mt-3 space-y-2.5">
                {allParticipants.map((m, idx) => (
                  <li
                    key={`${m.user?._id}-${idx}`}
                    className="flex items-center justify-between border border-zinc-800 bg-black px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-white">{m.user?.name}</span>
                    <span className="font-medium text-emerald-400">{m.role}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">File Attachments</h3>
                <label className="cursor-pointer text-xs font-bold text-emerald-400 hover:underline">
                  + Upload
                  <input type="file" className="hidden" onChange={handleUploadAttachment} />
                </label>
              </div>
              <ul className="mt-3 space-y-2">
                {(workspace.attachments || []).length === 0 ? (
                  <li className="text-xs text-zinc-500">No files attached yet.</li>
                ) : (
                  workspace.attachments.map((att) => (
                    <li key={att._id}>
                      <a
                        href={resolveMediaUrl(att.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate border border-zinc-800 bg-black px-3 py-2 text-xs font-medium text-blue-400 hover:underline"
                      >
                        {att.name}
                      </a>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TASKS TAB */}
      {tab === 'tasks' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateTask} className="card-surface space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Add New Task</h2>
              {tasks.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `tasks-${workspace.project?.title || projectId}`,
                      ['Title', 'Status', 'Priority', 'Assignee', 'Deadline'],
                      tasks.map((t) => [
                        t.title,
                        t.status,
                        t.priority,
                        t.assignedTo?.name || 'Unassigned',
                        formatDate(t.deadline),
                      ])
                    )
                  }
                  className="btn-secondary py-1.5 text-xs"
                >
                  Export Tasks CSV
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                placeholder="Task title *"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="input-field"
              />
              <select
                value={taskForm.assignedTo}
                onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                className="input-field"
              >
                <option value="">Unassigned</option>
                {allParticipants.map((m) => (
                  <option key={m.user?._id} value={m.user?._id}>
                    {m.user?.name} ({m.role})
                  </option>
                ))}
              </select>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                className="input-field"
              >
                {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                  <option key={p} value={p}>
                    Priority: {p}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={taskForm.deadline}
                onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                placeholder="Task description (optional)"
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                className="input-field flex-1"
              />
              <button type="submit" className="btn-primary shrink-0">
                Add Task
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {['To Do', 'In Progress', 'Completed'].map((col) => {
              const colTasks = tasks.filter((t) => t.status === col);
              return (
                <div key={col} className="card-surface p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-zinc-800 pb-2">
                    <h3 className="text-sm font-extrabold text-white">{col}</h3>
                    <span className="border border-zinc-700 bg-black px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {colTasks.map((t) => (
                      <div key={t._id} className="border border-zinc-800 bg-black p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-white">{t.title}</p>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(t._id)}
                            className="text-xs font-semibold text-rose-400 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                        {t.description && (
                          <p className="mt-1 text-xs text-zinc-400">{t.description}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                          <span>{t.assignedTo?.name || 'Unassigned'}</span>
                          <span className="font-semibold text-blue-400">{t.priority}</span>
                        </div>
                        <select
                          value={t.status}
                          onChange={(e) => handleTaskStatus(t._id, e.target.value)}
                          className="mt-2.5 w-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-semibold text-zinc-100"
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MILESTONES TAB */}
      {tab === 'milestones' && (
        <div className="space-y-6">
          {permissions.canManageMilestones && (
            <form onSubmit={handleCreateMilestone} className="card-surface space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  {editingMsId ? 'Edit Milestone' : 'Create Milestone'}
                </h2>
                {editingMsId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMsId(null);
                      setMsForm({
                        title: '',
                        description: '',
                        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
                      });
                    }}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Milestone Title *"
                  value={msForm.title}
                  onChange={(e) => setMsForm({ ...msForm, title: e.target.value })}
                  className="input-field sm:col-span-2"
                />
                <input
                  type="date"
                  required
                  value={msForm.dueDate}
                  onChange={(e) => setMsForm({ ...msForm, dueDate: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  placeholder="Deliverables and acceptance criteria..."
                  value={msForm.description}
                  onChange={(e) => setMsForm({ ...msForm, description: e.target.value })}
                  className="input-field flex-1"
                />
                <button type="submit" className="btn-primary shrink-0">
                  {editingMsId ? 'Update Milestone' : 'Create Milestone'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {milestones.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-zinc-400">
                No milestones created yet.
              </div>
            ) : (
              milestones.map((ms) => (
                <div key={ms._id} className="card-surface p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-lg font-bold text-white">{ms.title}</h3>
                        <StatusBadge status={ms.status} />
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">Due {formatDate(ms.dueDate)}</p>
                      {ms.description && (
                        <p className="mt-2 text-sm text-zinc-300">{ms.description}</p>
                      )}
                      {ms.submissionNotes && (
                        <p className="mt-2 border border-blue-500/40 bg-blue-950/40 p-3 text-xs text-blue-300">
                          Submission Notes: {ms.submissionNotes}
                        </p>
                      )}
                      {ms.reviewFeedback && (
                        <p className="mt-2 border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-300">
                          Owner Feedback: {ms.reviewFeedback}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {permissions.canManageMilestones && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsId(ms._id);
                              setMsForm({
                                title: ms.title || '',
                                description: ms.description || '',
                                dueDate: ms.dueDate
                                  ? new Date(ms.dueDate).toISOString().slice(0, 10)
                                  : '',
                              });
                            }}
                            className="btn-secondary py-1.5 text-xs"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMilestone(ms._id)}
                            className="btn-danger py-1.5 text-xs"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                      {ms.status !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => setMsSubmitId(ms._id)}
                          className="btn-secondary py-2 text-xs"
                        >
                          Submit Work
                        </button>
                      )}
                      {(permissions.isOwner || permissions.isAdmin) &&
                        ms.status === 'SUBMITTED' && (
                          <div className="space-y-2 border border-zinc-700 bg-black p-3">
                            <input
                              placeholder="Review feedback..."
                              value={msFeedbackMap[ms._id] || ''}
                              onChange={(e) =>
                                setMsFeedbackMap({ ...msFeedbackMap, [ms._id]: e.target.value })
                              }
                              className="input-field py-1.5 text-xs"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleReviewMilestone(ms._id, 'APPROVED')}
                                className="btn-primary flex-1 py-1.5 text-xs"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewMilestone(ms._id, 'REVISION_REQUESTED')
                                }
                                className="btn-danger flex-1 py-1.5 text-xs"
                              >
                                Request Revision
                              </button>
                            </div>
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {msSubmitId && (
            <form onSubmit={handleSubmitMilestone} className="card-surface space-y-4 p-6">
              <h3 className="text-base font-bold text-white">Submit Milestone Work</h3>
              <textarea
                rows={3}
                required
                placeholder="Describe what was completed for this milestone..."
                value={msSubmitNotes}
                onChange={(e) => setMsSubmitNotes(e.target.value)}
                className="input-field"
              />
              <input
                type="file"
                multiple
                onChange={(e) => setMsSubmitFiles(Array.from(e.target.files || []))}
                className="text-xs text-zinc-300"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMsSubmitId(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Submit Milestone
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TEAM CHAT TAB */}
      {tab === 'chat' && (
        <div className="card-surface flex flex-col p-6">
          <h2 className="text-base font-bold text-white">Workspace Team Discussion</h2>
          <p className="text-xs text-zinc-400">
            Private persistent channel for accepted team members and the project owner.
          </p>

          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto border border-zinc-800 bg-black p-4">
            {chatMessages.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-500">
                No team messages yet. Start the conversation below!
              </p>
            ) : (
              chatMessages.map((m) => {
                const isMine = m.author?._id === user?._id;
                return (
                  <div
                    key={m._id}
                    className={`border p-3 ${
                      isMine
                        ? 'border-blue-500/50 bg-blue-950/30'
                        : 'border-zinc-800 bg-zinc-950'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-400">
                        {m.author?.name} ({m.author?.role})
                      </span>
                      <span className="text-zinc-500">{formatRelativeTime(m.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-200">{m.content}</p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
            <input
              type="text"
              required
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Send a message to your project team..."
              className="input-field flex-1"
            />
            <button type="submit" className="btn-primary shrink-0">
              Send Message
            </button>
          </form>
        </div>
      )}

      {/* SUBMISSIONS TAB */}
      {tab === 'submissions' && (
        <div className="space-y-6">
          {!permissions.isOwner && (
            <form onSubmit={handleCreateSubmission} className="card-surface space-y-4 p-6">
              <h2 className="text-lg font-bold text-white">Submit Final Completed Project</h2>
              <textarea
                rows={4}
                required
                minLength={20}
                placeholder="Project summary, implemented architecture, and test results *"
                value={subForm.summary}
                onChange={(e) => setSubForm({ ...subForm, summary: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <input
                  type="url"
                  required
                  placeholder="GitHub Repository URL *"
                  value={subForm.githubRepoUrl}
                  onChange={(e) => setSubForm({ ...subForm, githubRepoUrl: e.target.value })}
                  className="input-field"
                />
                <input
                  type="url"
                  placeholder="Live Deployment URL"
                  value={subForm.liveUrl}
                  onChange={(e) => setSubForm({ ...subForm, liveUrl: e.target.value })}
                  className="input-field"
                />
                <input
                  type="url"
                  placeholder="Documentation URL"
                  value={subForm.documentationUrl}
                  onChange={(e) => setSubForm({ ...subForm, documentationUrl: e.target.value })}
                  className="input-field"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Completion notes (optional)"
                value={subForm.completionNotes}
                onChange={(e) => setSubForm({ ...subForm, completionNotes: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-400">
                    Screenshots (optional)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) =>
                      setSubForm({ ...subForm, screenshots: Array.from(e.target.files || []) })
                    }
                    className="text-xs text-zinc-300"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-400">
                    Supporting Files / Docs (optional)
                  </label>
                  <input
                    type="file"
                    multiple
                    onChange={(e) =>
                      setSubForm({ ...subForm, supportingFiles: Array.from(e.target.files || []) })
                    }
                    className="text-xs text-zinc-300"
                  />
                </div>
              </div>
              <button type="submit" disabled={submittingFinal} className="btn-primary">
                {submittingFinal ? 'Submitting...' : 'Submit Final Project'}
              </button>
            </form>
          )}

          <div className="space-y-4">
            {submissions.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-zinc-400">
                No final project submissions yet.
              </div>
            ) : (
              submissions.map((sub) => (
                <div key={sub._id} className="card-surface space-y-3 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-white">
                        Submitted by {sub.submittedBy?.name}
                      </span>
                      <span className="ml-2 text-xs text-zinc-500">
                        {formatDate(sub.createdAt)}
                      </span>
                    </div>
                    <StatusBadge status={sub.status} />
                  </div>
                  <p className="text-sm text-zinc-300">{sub.summary}</p>
                  <div className="flex flex-wrap gap-4 text-xs">
                    {sub.githubRepoUrl && (
                      <a
                        href={sub.githubRepoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-blue-400 hover:underline"
                      >
                        GitHub Repo
                      </a>
                    )}
                    {sub.liveUrl && (
                      <a
                        href={sub.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-emerald-400 hover:underline"
                      >
                        Live Deployment
                      </a>
                    )}
                  </div>
                  {sub.ownerFeedback && (
                    <p className="border border-zinc-800 bg-black p-3 text-xs text-zinc-300">
                      Owner Review: {sub.ownerFeedback}
                    </p>
                  )}

                  {(permissions.isOwner || permissions.isAdmin) &&
                    ['SUBMITTED', 'UNDER_REVIEW'].includes(sub.status) && (
                      <div className="space-y-3 border-t border-zinc-800 pt-3">
                        <textarea
                          rows={2}
                          placeholder="Provide feedback for the student team..."
                          value={subFeedbackMap[sub._id] || ''}
                          onChange={(e) =>
                            setSubFeedbackMap({ ...subFeedbackMap, [sub._id]: e.target.value })
                          }
                          className="input-field text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleReviewSubmission(sub._id, 'APPROVED')}
                            className="btn-primary py-2 text-xs"
                          >
                            Approve & Complete Project
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleReviewSubmission(sub._id, 'MODIFICATION_REQUESTED')
                            }
                            className="btn-danger py-2 text-xs"
                          >
                            Request Modifications
                          </button>
                        </div>
                      </div>
                    )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* REVIEWS TAB */}
      {tab === 'reviews' && (
        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-white">Peer & Owner Reviews</h2>
          {workspace.project?.status !== 'COMPLETED' ? (
            <p className="mt-3 text-sm text-zinc-400">
              Reviews can be submitted once the final project submission is approved and the project
              status is Completed.
            </p>
          ) : reviewableParticipants.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-400">
              No other participants available to review in this workspace.
            </p>
          ) : (
            <form onSubmit={handleSubmitReview} className="mt-4 max-w-xl space-y-4">
              <select
                required
                value={reviewForm.reviewedUserId}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, reviewedUserId: e.target.value })
                }
                className="input-field"
              >
                <option value="">Select Participant to Review</option>
                {reviewableParticipants.map((p) => (
                  <option key={p.user._id} value={p.user._id}>
                    {p.user.name} ({p.role})
                  </option>
                ))}
              </select>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Rating (1–5)
                </label>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                  className="input-field"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={3}
                required
                minLength={10}
                placeholder="Write constructive feedback about collaboration, code quality, and delivery..."
                value={reviewForm.feedback}
                onChange={(e) => setReviewForm({ ...reviewForm, feedback: e.target.value })}
                className="input-field"
              />
              <button type="submit" className="btn-primary">
                Submit Review
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
