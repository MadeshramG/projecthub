import { useEffect, useState } from 'react';
import { organizationService } from '../../services/organizationService';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ORGANIZATION_TYPES } from '../../utils/constants';
import { resolveMediaUrl } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function OrganizationProfilePage() {
  const { setProfile, refreshMe } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [profileData, setProfileData] = useState(null);

  const [form, setForm] = useState({
    organizationName: '',
    description: '',
    industry: '',
    organizationType: 'Startup',
    website: '',
    location: '',
    contactPerson: '',
    contactNumber: '',
    linkedin: '',
    github: '',
    twitter: '',
  });

  const [verifForm, setVerifForm] = useState({
    registrationNumber: '',
    supportingNotes: '',
    files: [],
  });
  const [requestingVerif, setRequestingVerif] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await organizationService.getMyOrganization();
      const p = res.data?.profile;
      setProfileData(p);
      if (p) {
        setForm({
          organizationName: p.organizationName || '',
          description: p.description || '',
          industry: p.industry || '',
          organizationType: p.organizationType || 'Startup',
          website: p.website || '',
          location: p.location || '',
          contactPerson: p.contactPerson || '',
          contactNumber: p.contactNumber || '',
          linkedin: p.socialLinks?.linkedin || '',
          github: p.socialLinks?.github || '',
          twitter: p.socialLinks?.twitter || '',
        });
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await organizationService.updateMyOrganization({
        organizationName: form.organizationName,
        description: form.description,
        industry: form.industry,
        organizationType: form.organizationType,
        website: form.website,
        location: form.location,
        contactPerson: form.contactPerson,
        contactNumber: form.contactNumber,
        socialLinks: {
          linkedin: form.linkedin,
          github: form.github,
          twitter: form.twitter,
          other: '',
        },
      });
      setProfile(res.data.profile);
      setProfileData(res.data.profile);
      await refreshMe();
      toast.success('Organization profile saved!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const res = await organizationService.uploadLogo(file);
      setProfileData((prev) => ({ ...prev, logo: res.data.logo }));
      await refreshMe();
      toast.success('Organization logo uploaded!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRequestVerification = async (e) => {
    e.preventDefault();
    setRequestingVerif(true);
    try {
      await organizationService.requestVerification(verifForm);
      toast.success('Verification request submitted!');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRequestingVerif(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await authService.changePassword(pwForm);
      toast.success('Password updated!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading organization profile..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Organization Profile</h1>
          <p className="text-sm text-zinc-400">
            Manage your public organization brand, verification badge, and security settings.
          </p>
        </div>
        {profileData?.isVerified ? (
          <span className="border border-emerald-500 bg-emerald-950 px-3.5 py-1.5 text-xs font-bold text-emerald-400">
            Verified Organization
          </span>
        ) : (
          <StatusBadge status={profileData?.verificationStatus || 'UNVERIFIED'} />
        )}
      </div>

      {/* Logo Upload */}
      <div className="card-surface flex flex-col items-center gap-5 p-6 sm:flex-row">
        {profileData?.logo?.url ? (
          <img
            src={resolveMediaUrl(profileData.logo.url)}
            alt={form.organizationName}
            className="h-20 w-20 border border-zinc-700 object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center border border-blue-500 bg-blue-600 text-2xl font-black text-white">
            {form.organizationName?.charAt(0) || 'O'}
          </div>
        )}
        <div>
          <h2 className="text-base font-bold text-white">Company Logo</h2>
          <p className="text-xs text-zinc-400">JPG, PNG, or WebP up to 5 MB.</p>
          <label className="btn-secondary mt-3 cursor-pointer py-2 text-xs">
            {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleLogoUpload}
            />
          </label>
        </div>
      </div>

      {/* Organization Details Form */}
      <form onSubmit={handleSave} className="card-surface space-y-5 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-white">Organization Details</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            required
            placeholder="Organization Name"
            value={form.organizationName}
            onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
            className="input-field"
          />
          <select
            value={form.organizationType}
            onChange={(e) => setForm({ ...form, organizationType: e.target.value })}
            className="input-field"
          >
            {ORGANIZATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            placeholder="Industry (e.g. FinTech, SaaS, EdTech)"
            value={form.industry}
            onChange={(e) => setForm({ ...form, industry: e.target.value })}
            className="input-field"
          />
          <input
            type="url"
            placeholder="Website URL"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            className="input-field"
          />
          <input
            placeholder="Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="input-field"
          />
          <input
            required
            placeholder="Contact Person"
            value={form.contactPerson}
            onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
            className="input-field"
          />
          <input
            required
            placeholder="Contact Number"
            value={form.contactNumber}
            onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            className="input-field"
          />
          <input
            type="url"
            placeholder="LinkedIn URL"
            value={form.linkedin}
            onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
            className="input-field"
          />
        </div>
        <textarea
          rows={4}
          placeholder="Tell students about your organization, engineering culture, and mission..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="input-field"
        />
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save Organization Profile'}
          </button>
        </div>
      </form>

      {/* Verification Request */}
      {!profileData?.isVerified && (
        <form onSubmit={handleRequestVerification} className="card-surface space-y-4 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white">Request Organization Verification</h2>
          <p className="text-sm text-zinc-400">
            Verified organizations display an official badge on all project listings and profiles.
          </p>

          {profileData?.verificationStatus === 'PENDING' ? (
            <div className="border border-amber-500/50 bg-amber-950 p-4 text-sm font-medium text-amber-300">
              Your verification request is currently pending administrator review.
            </div>
          ) : (
            <>
              <input
                placeholder="Company Registration / Tax ID (Optional)"
                value={verifForm.registrationNumber}
                onChange={(e) =>
                  setVerifForm({ ...verifForm, registrationNumber: e.target.value })
                }
                className="input-field"
              />
              <textarea
                rows={3}
                placeholder="Provide official domain notes or verification context..."
                value={verifForm.supportingNotes}
                onChange={(e) => setVerifForm({ ...verifForm, supportingNotes: e.target.value })}
                className="input-field"
              />
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-400">
                  Supporting Documents (PDF/Images, optional)
                </label>
                <input
                  type="file"
                  multiple
                  onChange={(e) =>
                    setVerifForm({ ...verifForm, files: Array.from(e.target.files || []) })
                  }
                  className="text-sm text-zinc-300"
                />
              </div>
              <button type="submit" disabled={requestingVerif} className="btn-primary">
                {requestingVerif ? 'Submitting...' : 'Submit Verification Request'}
              </button>
            </>
          )}
        </form>
      )}

      {/* Security */}
      <form onSubmit={handleChangePassword} className="card-surface space-y-4 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-white">Account Security</h2>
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
            placeholder="Confirm Password"
            value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            className="input-field"
          />
        </div>
        <button type="submit" className="btn-secondary">
          Update Password
        </button>
      </form>
    </div>
  );
}
