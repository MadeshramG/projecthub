import { useState } from 'react';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminSettingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await authService.changePassword(pwForm);
      toast.success('Administrator password updated!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Administrator Settings</h1>
        <p className="text-sm text-zinc-400">Signed in as {user?.email}</p>
      </div>

      <form onSubmit={handleSubmit} className="card-surface max-w-xl space-y-4 p-6">
        <h2 className="text-base font-bold text-white">Update Password</h2>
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
        <button type="submit" className="btn-primary">
          Save Password
        </button>
      </form>
    </div>
  );
}
