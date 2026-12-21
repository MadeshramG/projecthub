import { useEffect, useState } from 'react';
import { studentService } from '../../services/studentService';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { parseCommaList, resolveMediaUrl } from '../../utils/formatters';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function StudentProfileSettingsPage() {
  const { setProfile, refreshMe } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    collegeName: '',
    department: '',
    academicYear: '',
    phoneNumber: '',
    bio: '',
    technicalSkills: '',
    programmingLanguages: '',
    frameworks: '',
    toolsAndTechnologies: '',
    areasOfInterest: '',
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    profileVisibility: 'PUBLIC',
  });
  const [avatarUrl, setAvatarUrl] = useState('');
  const [completion, setCompletion] = useState(0);
  const [previousExperience, setPreviousExperience] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [certificates, setCertificates] = useState([]);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    studentService
      .getMyProfile()
      .then((res) => {
        const p = res.data?.profile;
        if (p) {
          setForm({
            fullName: p.fullName || '',
            collegeName: p.collegeName || '',
            department: p.department || '',
            academicYear: p.academicYear || '',
            phoneNumber: p.phoneNumber || '',
            bio: p.bio || '',
            technicalSkills: (p.technicalSkills || []).join(', '),
            programmingLanguages: (p.programmingLanguages || []).join(', '),
            frameworks: (p.frameworks || []).join(', '),
            toolsAndTechnologies: (p.toolsAndTechnologies || []).join(', '),
            areasOfInterest: (p.areasOfInterest || []).join(', '),
            githubUrl: p.githubUrl || '',
            linkedinUrl: p.linkedinUrl || '',
            portfolioUrl: p.portfolioUrl || '',
            profileVisibility: p.profileVisibility || 'PUBLIC',
          });
          setAvatarUrl(p.profilePicture?.url || '');
          setCompletion(p.completionPercentage || 0);
          setPreviousExperience(p.previousExperience || []);
          setAchievements(p.achievements || []);
          setCertificates(p.certificates || []);
        }
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await studentService.uploadAvatar(file);
      setAvatarUrl(res.data.profilePicture.url);
      setCompletion(res.data.completionPercentage);
      await refreshMe();
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName,
        collegeName: form.collegeName,
        department: form.department,
        academicYear: form.academicYear,
        phoneNumber: form.phoneNumber,
        bio: form.bio,
        technicalSkills: parseCommaList(form.technicalSkills),
        programmingLanguages: parseCommaList(form.programmingLanguages),
        frameworks: parseCommaList(form.frameworks),
        toolsAndTechnologies: parseCommaList(form.toolsAndTechnologies),
        areasOfInterest: parseCommaList(form.areasOfInterest),
        githubUrl: form.githubUrl,
        linkedinUrl: form.linkedinUrl,
        portfolioUrl: form.portfolioUrl,
        profileVisibility: form.profileVisibility,
        previousExperience: previousExperience.filter((item) => item.title?.trim()),
        achievements: achievements.filter((item) => item.title?.trim()),
        certificates: certificates.filter((item) => item.title?.trim()),
      };
      const res = await studentService.updateMyProfile(payload);
      setProfile(res.data.profile);
      setCompletion(res.data.profile.completionPercentage);
      await refreshMe();
      toast.success('Profile saved to database!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await authService.changePassword(pwForm);
      toast.success('Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  if (loading) return <PageLoader label="Loading your profile settings..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Profile & Account Settings</h1>
          <p className="text-sm text-zinc-400">
            Keep your skills and portfolio details up to date for better project recommendations.
          </p>
        </div>
        <div className="border border-emerald-500 bg-emerald-950 px-4 py-2 text-sm font-bold text-emerald-400">
          Completion: {completion}%
        </div>
      </div>

      {/* Profile Avatar */}
      <div className="card-surface flex flex-col items-center gap-5 p-6 sm:flex-row">
        {avatarUrl ? (
          <img
            src={resolveMediaUrl(avatarUrl)}
            alt={form.fullName}
            className="h-20 w-20 border border-zinc-700 object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center border border-blue-500 bg-blue-600 text-2xl font-bold text-white">
            {form.fullName?.charAt(0) || 'S'}
          </div>
        )}
        <div>
          <h2 className="text-base font-bold text-white">Profile Photo</h2>
          <p className="text-xs text-zinc-400">JPG, PNG, or WebP up to 5 MB.</p>
          <label className="btn-secondary mt-3 cursor-pointer py-2 text-xs">
            {uploadingAvatar ? 'Uploading...' : 'Upload New Photo'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleAvatarUpload}
              disabled={uploadingAvatar}
            />
          </label>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile} className="card-surface space-y-6 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-white">Academic & Personal Information</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Full Name
            </label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              College Name
            </label>
            <input
              required
              value={form.collegeName}
              onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Department
            </label>
            <input
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Academic Year
            </label>
            <select
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              className="input-field"
            >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="Postgraduate">Postgraduate</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Phone Number
            </label>
            <input
              value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Profile & Portfolio Visibility
            </label>
            <select
              value={form.profileVisibility}
              onChange={(e) => setForm({ ...form, profileVisibility: e.target.value })}
              className="input-field"
            >
              <option value="PUBLIC">Public (Visible in Find Teammates & Portfolio)</option>
              <option value="PRIVATE">Private (Hidden from public searches)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">Bio</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Summarize your engineering strengths, projects, and goals..."
            className="input-field"
          />
        </div>

        <h2 className="border-t border-zinc-800 pt-5 text-lg font-bold text-white">
          Skills & Technologies (comma-separated)
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Technical Skills
            </label>
            <input
              value={form.technicalSkills}
              onChange={(e) => setForm({ ...form, technicalSkills: e.target.value })}
              placeholder="React.js, Node.js, MongoDB, REST APIs"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Programming Languages
            </label>
            <input
              value={form.programmingLanguages}
              onChange={(e) => setForm({ ...form, programmingLanguages: e.target.value })}
              placeholder="JavaScript, TypeScript, Python"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Frameworks
            </label>
            <input
              value={form.frameworks}
              onChange={(e) => setForm({ ...form, frameworks: e.target.value })}
              placeholder="Express.js, Tailwind CSS, Next.js"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
              Tools & Technologies
            </label>
            <input
              value={form.toolsAndTechnologies}
              onChange={(e) => setForm({ ...form, toolsAndTechnologies: e.target.value })}
              placeholder="Git, Docker, MongoDB Compass"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
            Areas of Interest
          </label>
          <input
            value={form.areasOfInterest}
            onChange={(e) => setForm({ ...form, areasOfInterest: e.target.value })}
            placeholder="Web Development, Artificial Intelligence, Cloud Computing"
            className="input-field"
          />
        </div>

        <h2 className="border-t border-zinc-800 pt-5 text-lg font-bold text-white">
          Social & Portfolio Links
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            type="url"
            value={form.githubUrl}
            onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
            placeholder="https://github.com/username"
            className="input-field"
          />
          <input
            type="url"
            value={form.linkedinUrl}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            placeholder="https://linkedin.com/in/username"
            className="input-field"
          />
          <input
            type="url"
            value={form.portfolioUrl}
            onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
            placeholder="https://myportfolio.dev"
            className="input-field"
          />
        </div>

        {/* Previous Experience */}
        <div className="border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Previous Project Experience</h3>
            <button
              type="button"
              onClick={() =>
                setPreviousExperience([
                  ...previousExperience,
                  { title: '', organization: '', duration: '', description: '' },
                ])
              }
              className="btn-secondary py-1.5 text-xs"
            >
              Add Experience
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {previousExperience.map((exp, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 border border-zinc-800 bg-black p-3 sm:grid-cols-4">
                <input
                  placeholder="Project / Role Title"
                  value={exp.title}
                  onChange={(e) => {
                    const copy = [...previousExperience];
                    copy[idx] = { ...copy[idx], title: e.target.value };
                    setPreviousExperience(copy);
                  }}
                  className="input-field"
                />
                <input
                  placeholder="Organization / Lab"
                  value={exp.organization}
                  onChange={(e) => {
                    const copy = [...previousExperience];
                    copy[idx] = { ...copy[idx], organization: e.target.value };
                    setPreviousExperience(copy);
                  }}
                  className="input-field"
                />
                <input
                  placeholder="Duration (e.g. 3 Months)"
                  value={exp.duration}
                  onChange={(e) => {
                    const copy = [...previousExperience];
                    copy[idx] = { ...copy[idx], duration: e.target.value };
                    setPreviousExperience(copy);
                  }}
                  className="input-field"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPreviousExperience(previousExperience.filter((_, i) => i !== idx))
                  }
                  className="btn-danger text-xs"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Certificates */}
        <div className="border-t border-zinc-800 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Certificates</h3>
            <button
              type="button"
              onClick={() =>
                setCertificates([
                  ...certificates,
                  { title: '', issuer: '', issuedDate: '', credentialUrl: '' },
                ])
              }
              className="btn-secondary py-1.5 text-xs"
            >
              Add Certificate
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {certificates.map((cert, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 border border-zinc-800 bg-black p-3 sm:grid-cols-4">
                <input
                  placeholder="Certificate Title"
                  value={cert.title}
                  onChange={(e) => {
                    const copy = [...certificates];
                    copy[idx] = { ...copy[idx], title: e.target.value };
                    setCertificates(copy);
                  }}
                  className="input-field"
                />
                <input
                  placeholder="Issuer"
                  value={cert.issuer}
                  onChange={(e) => {
                    const copy = [...certificates];
                    copy[idx] = { ...copy[idx], issuer: e.target.value };
                    setCertificates(copy);
                  }}
                  className="input-field"
                />
                <input
                  placeholder="Year / Date"
                  value={cert.issuedDate}
                  onChange={(e) => {
                    const copy = [...certificates];
                    copy[idx] = { ...copy[idx], issuedDate: e.target.value };
                    setCertificates(copy);
                  }}
                  className="input-field"
                />
                <button
                  type="button"
                  onClick={() => setCertificates(certificates.filter((_, i) => i !== idx))}
                  className="btn-danger text-xs"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>

      {/* Security / Change Password */}
      <form onSubmit={handlePasswordChange} className="card-surface space-y-4 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-white">Change Password</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            className="input-field"
          />
          <input
            type="password"
            required
            placeholder="New Password"
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            className="input-field"
          />
          <input
            type="password"
            required
            placeholder="Confirm New Password"
            value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            className="input-field"
          />
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={savingPw} className="btn-secondary">
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
