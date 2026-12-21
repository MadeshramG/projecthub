import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listReports();
      setReports(res.data?.reports || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (id, status, hideTarget = false) => {
    try {
      await adminService.handleReport(id, {
        status,
        adminActionNotes: notesMap[id] || '',
        hideTarget,
      });
      toast.success(`Report marked as ${status}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading reports..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Report Management</h1>
        <p className="text-sm text-zinc-400">
          Investigate flagged projects, reviews, and accounts and record administrative actions.
        </p>
      </div>

      {reports.length === 0 ? (
        <EmptyState
          title="No Reports Found"
          description="No content reports have been submitted."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div key={rep._id} className="card-surface space-y-3 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="border border-blue-500/50 bg-blue-950 px-2.5 py-1 text-xs font-bold text-blue-300">
                    {rep.targetType}
                  </span>
                  <StatusBadge status={rep.status} />
                </div>
                <span className="text-xs text-zinc-400">
                  Reported by {rep.reporter?.name} on {formatDate(rep.createdAt)}
                </span>
              </div>

              <p className="text-sm font-bold text-white">{rep.reason}</p>
              {rep.details && <p className="text-xs text-zinc-300">{rep.details}</p>}

              {['PENDING', 'INVESTIGATING'].includes(rep.status) && (
                <div className="space-y-2 border-t border-zinc-800 pt-3">
                  <input
                    placeholder="Admin investigation & action notes..."
                    value={notesMap[rep._id] || ''}
                    onChange={(e) => setNotesMap({ ...notesMap, [rep._id]: e.target.value })}
                    className="input-field text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction(rep._id, 'RESOLVED', true)}
                      className="btn-danger py-1.5 text-xs"
                    >
                      Resolve & Remove/Hide Target
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(rep._id, 'RESOLVED', false)}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(rep._id, 'DISMISSED', false)}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
