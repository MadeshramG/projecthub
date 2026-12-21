import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listProjects({ limit: 50 });
      setProjects(res.data?.projects || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleModerate = async (id, payload) => {
    try {
      await adminService.moderateProject(id, payload);
      toast.success('Project moderation updated.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading projects..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Project Moderation</h1>
        <p className="text-sm text-zinc-400">
          Monitor all project listings, toggle visibility, or remove policy-violating posts.
        </p>
      </div>

      <div className="space-y-3">
        {projects.map((p) => (
          <div
            key={p._id}
            className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/projects/${p._id}`}
                  className="font-bold text-white hover:text-blue-400"
                >
                  {p.title}
                </Link>
                <StatusBadge status={p.status} />
                <span className="border border-zinc-700 bg-black px-2 py-0.5 text-[11px] font-semibold text-zinc-300">
                  {p.visibility}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                Owner: {p.owner?.name} ({p.ownerRole}) · {p.category}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  handleModerate(p._id, {
                    visibility: p.visibility === 'PUBLIC' ? 'HIDDEN' : 'PUBLIC',
                  })
                }
                className="btn-secondary py-1.5 text-xs"
              >
                {p.visibility === 'PUBLIC' ? 'Hide' : 'Show'}
              </button>
              {p.status !== 'REMOVED' && (
                <button
                  type="button"
                  onClick={() =>
                    handleModerate(p._id, { status: 'REMOVED', visibility: 'HIDDEN' })
                  }
                  className="btn-danger py-1.5 text-xs"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
