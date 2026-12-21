import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, resolveMediaUrl } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function AdminVerificationsPage() {
  const [requests, setRequests] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listVerifications();
      setRequests(res.data?.requests || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (id, decision) => {
    try {
      await adminService.reviewVerification(id, {
        decision,
        reviewNotes: notesMap[id] || '',
      });
      toast.success(`Verification request ${decision.toLowerCase()}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading verification requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">
          Organization Verification Requests
        </h1>
        <p className="text-sm text-zinc-400">
          Approve or reject organization verification badges.
        </p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No Verification Requests"
          description="Requests submitted by organizations will appear here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r._id} className="card-surface p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-bold text-white">
                      {r.organization?.organizationName}
                    </h3>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-xs text-zinc-400">
                    Official Email: {r.organization?.officialEmail} · Reg No:{' '}
                    {r.registrationNumber || 'N/A'} · Submitted {formatDate(r.createdAt)}
                  </p>
                  {r.supportingNotes && (
                    <p className="mt-2 text-sm text-zinc-300">{r.supportingNotes}</p>
                  )}
                  {r.documents?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {r.documents.map((doc) => (
                        <a
                          key={doc._id}
                          href={resolveMediaUrl(doc.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="border border-zinc-700 bg-black px-3 py-1.5 text-xs font-semibold text-blue-400 hover:underline"
                        >
                          {doc.name}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {r.status === 'PENDING' && (
                  <div className="flex w-full flex-col gap-2 lg:w-72">
                    <input
                      placeholder="Review notes (optional)..."
                      value={notesMap[r._id] || ''}
                      onChange={(e) => setNotesMap({ ...notesMap, [r._id]: e.target.value })}
                      className="input-field text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecision(r._id, 'APPROVED')}
                        className="btn-primary flex-1 py-2 text-xs"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(r._id, 'REJECTED')}
                        className="btn-danger flex-1 py-2 text-xs"
                      >
                        Reject
                      </button>
                    </div>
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
