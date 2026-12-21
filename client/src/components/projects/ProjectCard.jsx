import { Link } from 'react-router-dom';
import StatusBadge from '../ui/StatusBadge';
import { formatDate, resolveMediaUrl } from '../../utils/formatters';

export default function ProjectCard({
  project,
  onToggleBookmark,
  showMatchBadge = false,
  canBookmark = false,
}) {
  const ownerName =
    project.ownerProfile?.organizationName ||
    project.ownerProfile?.fullName ||
    project.owner?.name ||
    'Project Owner';

  const isVerified = project.ownerProfile?.isVerified;
  const matchScore = project.recommendation?.matchingScore;

  return (
    <div className="card-surface group flex flex-col overflow-hidden transition-colors hover:border-blue-500/70">
      <div className="relative h-36 w-full overflow-hidden border-b border-zinc-800 bg-gradient-to-br from-black via-blue-950 to-emerald-950">
        {project.banner?.url ? (
          <img
            src={resolveMediaUrl(project.banner.url)}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between p-4 text-zinc-100">
            <span className="inline-flex w-fit border border-blue-500/50 bg-black/70 px-2.5 py-1 text-xs font-semibold text-blue-300">
              {project.category}
            </span>
            <p className="text-xs font-semibold text-emerald-400">{project.projectType}</p>
          </div>
        )}

        <div className="absolute right-3 top-3 flex items-center gap-2">
          {showMatchBadge && typeof matchScore === 'number' && (
            <span className="border border-emerald-400 bg-emerald-600 px-2.5 py-1 text-xs font-bold text-black">
              {matchScore}% Match
            </span>
          )}
          {canBookmark && onToggleBookmark && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleBookmark(project._id);
              }}
              className={`border px-2.5 py-1 text-xs font-bold transition-colors ${
                project.isBookmarked
                  ? 'border-emerald-400 bg-emerald-500 text-black'
                  : 'border-zinc-600 bg-black/90 text-zinc-100 hover:border-emerald-400 hover:text-emerald-400'
              }`}
              title={project.isBookmarked ? 'Remove bookmark' : 'Bookmark project'}
            >
              {project.isBookmarked ? 'Saved' : 'Save'}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
            <span className="truncate">{ownerName}</span>
            {isVerified && (
              <span className="border border-emerald-600 bg-emerald-950 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-400">
                Verified
              </span>
            )}
          </div>
          <StatusBadge status={project.status} />
        </div>

        <Link
          to={`/projects/${project._id}`}
          className="line-clamp-2 text-lg font-bold text-white transition-colors group-hover:text-blue-400"
        >
          {project.title}
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-400">
          {project.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(project.requiredSkills || []).slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="border border-zinc-800 bg-black px-2.5 py-1 text-xs font-medium text-emerald-400"
            >
              {skill}
            </span>
          ))}
          {(project.requiredSkills || []).length > 4 && (
            <span className="border border-zinc-800 bg-black px-2 py-1 text-xs font-medium text-zinc-400">
              +{project.requiredSkills.length - 4}
            </span>
          )}
        </div>

        <div className="mt-auto pt-5">
          <div className="grid grid-cols-2 gap-y-2 border-t border-zinc-800 pt-3.5 text-xs text-zinc-400">
            <span>
              Spots: {project.availablePositions} / {project.requiredTeamSize}
            </span>
            <span>Duration: {project.duration}</span>
            <span>Mode: {project.workMode}</span>
            <span>Due: {formatDate(project.applicationDeadline)}</span>
          </div>

          <Link to={`/projects/${project._id}`} className="btn-primary mt-4 w-full py-2.5">
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
