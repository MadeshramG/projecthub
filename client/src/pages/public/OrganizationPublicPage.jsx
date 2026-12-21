import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { organizationService } from '../../services/organizationService';
import { resolveMediaUrl } from '../../utils/formatters';
import ProjectCard from '../../components/projects/ProjectCard';
import { PageLoader } from '../../components/ui/LoadingSkeleton';
import EmptyState from '../../components/ui/EmptyState';

export default function OrganizationPublicPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    organizationService
      .getOrganizationById(id)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader label="Loading organization profile..." />;
  if (!data?.profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title="Organization Not Found"
          action={
            <Link to="/projects" className="btn-primary">
              Browse Projects
            </Link>
          }
        />
      </div>
    );
  }

  const { profile, projects = [], reviews = [] } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          {profile.logo?.url ? (
            <img
              src={resolveMediaUrl(profile.logo.url)}
              alt={profile.organizationName}
              className="h-20 w-20 border border-zinc-700 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center border border-blue-500 bg-blue-600 text-2xl font-black text-white">
              {profile.organizationName?.charAt(0) || 'O'}
            </div>
          )}

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">{profile.organizationName}</h1>
              {profile.isVerified && (
                <span className="border border-emerald-500 bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-400">
                  Verified Organization
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-zinc-400">
              {profile.organizationType} {profile.industry ? `· ${profile.industry}` : ''}
            </p>
            <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-400">
              {profile.location && <span>Location: {profile.location}</span>}
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-blue-400 hover:underline"
                >
                  {profile.website}
                </a>
              )}
            </div>
          </div>
        </div>

        {profile.description && (
          <p className="mt-6 border-t border-zinc-800 pt-5 text-sm leading-relaxed text-zinc-300">
            {profile.description}
          </p>
        )}
      </div>

      <h2 className="mt-10 text-xl font-extrabold text-white">
        Published Projects ({projects.length})
      </h2>
      {projects.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No public projects published yet" />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p._id} project={{ ...p, ownerProfile: profile }} />
          ))}
        </div>
      )}

      {reviews.length > 0 && (
        <div className="card-surface mt-10 p-6">
          <h2 className="text-lg font-bold text-white">Student Reviews ({reviews.length})</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <div key={r._id} className="border border-zinc-800 bg-black p-4">
                <div className="flex justify-between">
                  <span className="text-sm font-bold text-white">{r.reviewer?.name}</span>
                  <span className="text-xs font-bold text-emerald-400">{r.rating}/5</span>
                </div>
                <p className="mt-1 text-xs text-zinc-300">{r.feedback}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
