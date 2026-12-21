import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  EXPERIENCE_LEVELS,
  PARTICIPATION_TYPES,
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  WORK_MODES,
} from '../../utils/constants';
import { parseCommaList, resolveMediaUrl } from '../../utils/formatters';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

const STEPS = [
  { num: 1, label: 'Basic Info' },
  { num: 2, label: 'Description' },
  { num: 3, label: 'Skills & Level' },
  { num: 4, label: 'Team & Mode' },
  { num: 5, label: 'Deadline' },
  { num: 6, label: 'Publish' },
];

const PROJECT_TEMPLATES = [
  {
    label: 'MERN SaaS Web App',
    title: 'Full-Stack MERN SaaS Collaboration Portal',
    category: 'Web Development',
    description:
      'Build a responsive MERN stack web application with JWT authentication, REST APIs, role-based dashboards, and MongoDB persistence.',
    objectivesText:
      'Design normalized Mongoose schemas and REST endpoints\nBuild responsive React + Tailwind dashboard views\nWrite integration tests and deployment documentation',
    requiredSkillsText: 'React.js, Node.js, Express.js, MongoDB, Tailwind CSS',
    duration: '8 Weeks',
    requiredTeamSize: 4,
  },
  {
    label: 'AI / ML Pipeline',
    title: 'Applied Machine Learning Prediction & Analytics Service',
    category: 'Machine Learning',
    description:
      'Train and evaluate a predictive ML model on structured datasets, expose inference through a clean API, and visualize results in a web dashboard.',
    objectivesText:
      'Clean and explore training dataset with reproducible notebooks\nTrain and benchmark baseline vs tuned ML models\nServe predictions via REST API and dashboard charts',
    requiredSkillsText: 'Python, Machine Learning, FastAPI, React.js, Data Science',
    duration: '10 Weeks',
    requiredTeamSize: 3,
  },
  {
    label: 'Mobile Cross-Platform App',
    title: 'Cross-Platform Student Utility Mobile Application',
    category: 'Mobile App Development',
    description:
      'Design and implement a mobile application for iOS and Android featuring offline-first caching, push notifications, and cloud API sync.',
    objectivesText:
      'Design mobile navigation and responsive screens\nIntegrate REST API auth and persistent state\nTest on Android/iOS simulators and package release build',
    requiredSkillsText: 'React Native, JavaScript, Node.js, MongoDB, UI/UX Design',
    duration: '8 Weeks',
    requiredTeamSize: 3,
  },
  {
    label: 'Cybersecurity Audit Tool',
    title: 'Automated Web Security & Dependency Audit Scanner',
    category: 'Cybersecurity',
    description:
      'Create an automated security scanner that checks HTTP headers, dependency advisories, and API auth misconfigurations with actionable remediation reports.',
    objectivesText:
      'Implement HTTP header and TLS posture checks\nBuild vulnerability severity scoring and reporting\nExport audit summaries cleanly for developer teams',
    requiredSkillsText: 'Cybersecurity, Node.js, Python, REST APIs, Linux',
    duration: '6 Weeks',
    requiredTeamSize: 2,
  },
];

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Web Development',
    projectType: user?.role === 'ORGANIZATION' ? 'Company Project' : 'Student Idea',
    githubRepoUrl: '',
    description: '',
    objectivesText: '',
    screeningQuestionsText: '',
    requiredSkillsText: '',
    experienceLevel: 'Intermediate',
    requiredTeamSize: 4,
    participationType: 'Both',
    workMode: 'Remote',
    location: 'Remote',
    duration: '8 Weeks',
    applicationDeadline: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
  });
  const [bannerFile, setBannerFile] = useState(null);
  const [existingBannerUrl, setExistingBannerUrl] = useState('');

  useEffect(() => {
    if (!isEditing) return;
    projectService
      .getProjectById(id)
      .then((res) => {
        const p = res.data?.project;
        if (p) {
          setForm({
            title: p.title || '',
            category: p.category || 'Web Development',
            projectType: p.projectType || 'Student Idea',
            githubRepoUrl: p.githubRepoUrl || '',
            description: p.description || '',
            objectivesText: (p.objectives || []).join('\n'),
            screeningQuestionsText: (p.screeningQuestions || []).join('\n'),
            requiredSkillsText: (p.requiredSkills || []).join(', '),
            experienceLevel: p.experienceLevel || 'Intermediate',
            requiredTeamSize: p.requiredTeamSize || 4,
            participationType: p.participationType || 'Both',
            workMode: p.workMode || 'Remote',
            location: p.location || 'Remote',
            duration: p.duration || '8 Weeks',
            applicationDeadline: p.applicationDeadline
              ? new Date(p.applicationDeadline).toISOString().slice(0, 10)
              : '',
          });
          setExistingBannerUrl(p.banner?.url || '');
        }
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEditing]);

  const validateCurrentStep = () => {
    if (step === 1 && form.title.trim().length < 5) {
      toast.error('Project title must be at least 5 characters.');
      return false;
    }
    if (step === 2 && form.description.trim().length < 20) {
      toast.error('Project description must be at least 20 characters.');
      return false;
    }
    if (step === 3 && parseCommaList(form.requiredSkillsText).length === 0) {
      toast.error('Specify at least one required skill.');
      return false;
    }
    if (step === 5 && (!form.duration.trim() || !form.applicationDeadline)) {
      toast.error('Duration and application deadline are required.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((s) => Math.min(6, s + 1));
    }
  };

  const handleSubmitProject = async (targetStatus) => {
    const skills = parseCommaList(form.requiredSkillsText);
    if (skills.length === 0) {
      toast.error('Please add at least one required skill in Step 3.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        projectType: form.projectType,
        githubRepoUrl: form.githubRepoUrl.trim(),
        description: form.description.trim(),
        objectives: form.objectivesText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
        screeningQuestions: form.screeningQuestionsText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 5),
        requiredSkills: skills,
        experienceLevel: form.experienceLevel,
        requiredTeamSize: Number(form.requiredTeamSize),
        participationType: form.participationType,
        workMode: form.workMode,
        location: form.workMode === 'Remote' ? form.location || 'Remote' : form.location,
        duration: form.duration.trim(),
        applicationDeadline: form.applicationDeadline,
        status: targetStatus,
      };

      let savedProject;
      if (isEditing) {
        const res = await projectService.updateProject(id, payload);
        savedProject = res.data.project;
      } else {
        const res = await projectService.createProject(payload);
        savedProject = res.data.project;
      }

      if (bannerFile && savedProject?._id) {
        await projectService.uploadBanner(savedProject._id, bannerFile);
      }

      toast.success(
        targetStatus === 'DRAFT'
          ? 'Project saved as draft!'
          : isEditing
            ? 'Project updated successfully!'
            : 'Project published to ProjectHub marketplace!'
      );
      navigate(`/projects/${savedProject._id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader label="Loading project editor..." />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">
          {isEditing ? 'Edit Project' : 'Create New Project'}
        </h1>
        <p className="text-sm text-zinc-400">
          Complete the 6 steps below to publish your opportunity or save as a draft.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="card-surface p-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STEPS.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => s.num < step && setStep(s.num)}
              className={`flex flex-col items-center border p-2 text-center transition ${
                step === s.num
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : s.num < step
                    ? 'border-emerald-500 bg-emerald-950 text-emerald-400'
                    : 'border-zinc-800 bg-black text-zinc-500'
              }`}
            >
              <span className="text-xs font-extrabold">Step {s.num}</span>
              <span className="mt-0.5 text-[11px] font-medium leading-tight">{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="card-surface p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 1: Basic Project Information</h2>

            {!isEditing && (
              <div className="border border-zinc-800 bg-black p-4">
                <p className="mb-2 text-xs font-bold uppercase text-emerald-400">
                  Optional: Quick-Fill Starter Template
                </p>
                <div className="flex flex-wrap gap-2">
                  {PROJECT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          title: tpl.title,
                          category: tpl.category,
                          description: tpl.description,
                          objectivesText: tpl.objectivesText,
                          requiredSkillsText: tpl.requiredSkillsText,
                          duration: tpl.duration,
                          requiredTeamSize: tpl.requiredTeamSize,
                        }))
                      }
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                Project Title *
              </label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Real-Time Student Collaboration Analytics Engine"
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="input-field"
                >
                  {PROJECT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Project Type *
                </label>
                <select
                  value={form.projectType}
                  onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                  className="input-field"
                >
                  {PROJECT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                GitHub Repository URL (Optional)
              </label>
              <input
                type="url"
                value={form.githubRepoUrl}
                onChange={(e) => setForm({ ...form, githubRepoUrl: e.target.value })}
                placeholder="https://github.com/org/repo"
                className="input-field"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Step 2: Description & Objectives</h2>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                Complete Description *
              </label>
              <textarea
                rows={5}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the problem statement, architecture, and expected deliverables..."
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                Key Objectives (one per line)
              </label>
              <textarea
                rows={4}
                value={form.objectivesText}
                onChange={(e) => setForm({ ...form, objectivesText: e.target.value })}
                placeholder={'Build REST API endpoints\nCreate responsive React dashboard\nWrite automated integration tests'}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                Optional Screening Questions for Applicants (one per line, max 5)
              </label>
              <textarea
                rows={3}
                value={form.screeningQuestionsText}
                onChange={(e) => setForm({ ...form, screeningQuestionsText: e.target.value })}
                placeholder={'Have you built and deployed a REST API before?\nShare a link to your strongest GitHub PR or project.'}
                className="input-field"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">
              Step 3: Required Skills & Technologies
            </h2>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                Required Skills (comma-separated) *
              </label>
              <input
                value={form.requiredSkillsText}
                onChange={(e) => setForm({ ...form, requiredSkillsText: e.target.value })}
                placeholder="React.js, Node.js, MongoDB, Tailwind CSS"
                className="input-field"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parseCommaList(form.requiredSkillsText).map((sk) => (
                  <span
                    key={sk}
                    className="border border-emerald-500/50 bg-black px-2.5 py-1 text-xs font-semibold text-emerald-400"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                Preferred Experience Level
              </label>
              <select
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                className="input-field"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">
              Step 4: Team Size & Participation Type
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Required Team Size (1–20) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={form.requiredTeamSize}
                  onChange={(e) => setForm({ ...form, requiredTeamSize: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Participation Type
                </label>
                <select
                  value={form.participationType}
                  onChange={(e) => setForm({ ...form, participationType: e.target.value })}
                  className="input-field"
                >
                  {PARTICIPATION_TYPES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Work Mode
                </label>
                <select
                  value={form.workMode}
                  onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                  className="input-field"
                >
                  {WORK_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Location
                </label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Remote or City, State"
                  className="input-field"
                />
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">
              Step 5: Duration & Application Deadline
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Project Duration *
                </label>
                <input
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="e.g. 8 Weeks or 3 Months"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
                  Application Deadline *
                </label>
                <input
                  type="date"
                  value={form.applicationDeadline}
                  onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-white">
              Step 6: Project Banner & Publishing
            </h2>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase text-zinc-400">
                Project Banner Image (Optional)
              </label>
              {(bannerFile || existingBannerUrl) && (
                <img
                  src={
                    bannerFile
                      ? URL.createObjectURL(bannerFile)
                      : resolveMediaUrl(existingBannerUrl)
                  }
                  alt="Banner preview"
                  className="mb-3 h-44 w-full border border-zinc-700 object-cover"
                />
              )}
              <label className="btn-secondary cursor-pointer">
                {bannerFile ? bannerFile.name : 'Choose Banner Image (JPG/PNG/WebP)'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="border border-emerald-500/40 bg-black p-5 text-sm">
              <p className="font-bold text-emerald-400">Ready to Launch: {form.title}</p>
              <p className="mt-1 text-xs text-zinc-400">
                {form.category} · {form.projectType} · {form.requiredTeamSize} spots ·{' '}
                {form.duration} · Due {form.applicationDeadline}
              </p>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="btn-secondary"
          >
            Previous
          </button>

          <div className="flex flex-wrap gap-2">
            {step === 6 ? (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitProject('DRAFT')}
                  className="btn-secondary"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitProject('OPEN')}
                  className="btn-primary"
                >
                  {submitting
                    ? 'Publishing...'
                    : isEditing
                      ? 'Save & Publish'
                      : 'Publish Project'}
                </button>
              </>
            ) : (
              <button type="button" onClick={handleNext} className="btn-primary">
                Next Step
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
