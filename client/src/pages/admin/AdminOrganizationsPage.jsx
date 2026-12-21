import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function AdminOrganizationsPage() {
  const [orgs, setOrgs] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listOrganizations({
        verificationStatus: filterStatus || undefined,
      });
      setOrgs(res.data?.organizations || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filterStatus]);

  const toggleSuspend = async (org) => {
    try {
      if (org.user?.status === 'ACTIVE') {
        await adminService.suspendUser(org.user._id, 'Suspended by administrator');
        toast.success('Organization suspended.');
      } else {
        await adminService.reactivateUser(org.user._id);
        toast.success('Organization reactivated.');
      }
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading organizations..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Organizations</h1>
          <p className="text-sm text-zinc-400">
            Review organization verification statuses and manage account standing.
          </p>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="input-field w-full sm:w-52"
        >
          <option value="">All Verification States</option>
          <option value="APPROVED">Verified</option>
          <option value="PENDING">Pending</option>
          <option value="UNVERIFIED">Unverified</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <div className="space-y-3">
        {orgs.map((org) => (
          <div
            key={org._id}
            className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-white">{org.organizationName}</h3>
                {org.isVerified && (
                  <span className="border border-emerald-500 bg-emerald-950 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-400">
                    Verified
                  </span>
                )}
                <StatusBadge status={org.verificationStatus} />
                <StatusBadge status={org.user?.status} />
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {org.organizationType} · {org.officialEmail} · Contact: {org.contactPerson}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleSuspend(org)}
              className={
                org.user?.status === 'ACTIVE'
                  ? 'btn-danger py-2 text-xs'
                  : 'btn-secondary py-2 text-xs'
              }
            >
              {org.user?.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
