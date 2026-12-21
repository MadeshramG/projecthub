import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { addonsService } from '../../services/addonsService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  PARTICIPATION_TYPES,
} from '../../utils/constants';
import ProjectCard from '../../components/projects/ProjectCard';
import { CardSkeleton } from '../../components/ui/LoadingSkeleton';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';

export default function ProjectsMarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [projectType, setProjectType] = useState(searchParams.get('projectType') || '');
  const [skill, setSkill] = useState(searchParams.get('skill') || '');
  const [duration, setDuration] = useState(searchParams.get('duration') || '');
  const [participationType, setParticipationType] = useState(
    searchParams.get('participationType') || ''
  );
  const [status, setStatus] = useState(searchParams.get('status') || 'ALL');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedPresets, setSavedPresets] = useState([]);

  const debouncedSearch = useDebounce(search, 350);
  const debouncedSkill = useDebounce(skill, 350);

  useEffect(() => {
    if (isAuthenticated) {
      addonsService
        .listSavedSearches()
        .then((res) => setSavedPresets(res.data?.presets || []))
        .catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    const loadProjects = async () => {
      setLoading(true);
      try {
        const params = { page, limit: 9, sort, status };
        if (debouncedSearch) params.search = debouncedSearch;
        if (category) params.category = category;
        if (projectType) params.projectType = projectType;
        if (debouncedSkill) params.skill = debouncedSkill;
        if (duration) params.duration = duration;
        if (participationType) params.participationType = participationType;

        const res = await projectService.getProjects(params);
        if (active) {
          setProjects(res.data?.projects || []);
          setMeta(res.meta || null);
        }
      } catch {
        if (active) toast.error('Failed to load project listings.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProjects();
    return () => {
      active = false;
    };
  }, [
    debouncedSearch,
    category,
    projectType,
    debouncedSkill,
    duration,
    participationType,
    status,
    sort,
    page,
  ]);

  const handleClearFilters = () => {
    setSearch('');
    setCategory('');
    setProjectType('');
    setSkill('');
    setDuration('');
    setParticipationType('');
    setStatus('ALL');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const handleSavePreset = async () => {
    const name = window.prompt('Name this filter preset (e.g. React Remote Startups):');
    if (!name || !name.trim()) return;
    try {
      const res = await addonsService.createSavedSearch({
        name: name.trim(),
        filters: {
          search,
          category,
          projectType,
          skill,
          duration,
          participationType,
          status,
          sort,
        },
      });
      setSavedPresets((prev) => [res.data.preset, ...prev]);
      toast.success('Filter preset saved!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const applyPreset = (preset) => {
    const f = preset.filters || {};
    setSearch(f.search || '');
    setCategory(f.category || '');
    setProjectType(f.projectType || '');
    setSkill(f.skill || '');
    setDuration(f.duration || '');
    setParticipationType(f.participationType || '');
    setStatus(f.status || 'ALL');
    setSort(f.sort || 'newest');
    setPage(1);
  };

  const deletePreset = async (presetId) => {
    try {
      await addonsService.deleteSavedSearch(presetId);
      setSavedPresets((prev) => prev.filter((p) => p._id !== presetId));
      toast.success('Preset removed.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleBookmark = async (projectId) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to bookmark projects.');
      return;
    }
    try {
      const res = await projectService.toggleBookmark(projectId);
      setProjects((prev) =>
        prev.map((p) =>
          p._id === projectId
            ? {
                ...p,
                isBookmarked: res.data.isBookmarked,
                bookmarksCount: res.data.bookmarksCount,
              }
            : p
        )
      );
      toast.success(res.message);
    } catch {
      toast.error('Could not update bookmark.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Project Marketplace</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Discover real-world software engineering projects, startup challenges, and student
            ideas.
          </p>
        </div>
        {isAuthenticated && ['STUDENT', 'ORGANIZATION'].includes(user?.role) && (
          <Link to="/projects/new" className="btn-primary">
            Publish Project
          </Link>
        )}
      </div>

      {/* Search and Filters Bar */}
      <div className="card-surface mt-6 p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by project title or technology..."
              className="input-field"
            />
          </div>

          <div className="md:col-span-3">
            <input
              type="text"
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by skill (e.g. React, Python)"
              className="input-field"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="deadline">Sort: Deadline</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-secondary w-full"
            >
              Reset Filters
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">All Categories</option>
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={projectType}
            onChange={(e) => {
              setProjectType(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">All Project Types</option>
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={participationType}
            onChange={(e) => {
              setParticipationType(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">Any Participation</option>
            {PARTICIPATION_TYPES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={duration}
            onChange={(e) => {
              setDuration(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">Any Duration</option>
            <option value="Week">Weeks (Short-term)</option>
            <option value="Month">Months (Long-term)</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="ALL">All Active Statuses</option>
            <option value="OPEN">Open for Applications</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="PAUSED">Paused</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        {isAuthenticated && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
            <button type="button" onClick={handleSavePreset} className="btn-secondary px-3 py-1.5 text-xs">
              Save Current Filters
            </button>
            {savedPresets.map((preset) => (
              <div
                key={preset._id}
                className="inline-flex items-center border border-blue-500/50 bg-black text-xs"
              >
                <button
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1 font-semibold text-blue-400 hover:bg-blue-950"
                >
                  {preset.name}
                </button>
                <button
                  type="button"
                  onClick={() => deletePreset(preset._id)}
                  className="border-l border-zinc-800 px-2 py-1 text-rose-400 hover:bg-rose-950"
                  title="Delete preset"
                >
                  X
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="mt-8">
        {loading ? (
          <CardSkeleton count={6} />
        ) : projects.length === 0 ? (
          <EmptyState
            title="No matching projects found"
            description="Try clearing some filters or searching for another technology stack."
            action={
              <button type="button" onClick={handleClearFilters} className="btn-secondary">
                Clear All Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  canBookmark={isAuthenticated}
                  onToggleBookmark={handleToggleBookmark}
                />
              ))}
            </div>
            <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
          </>
        )}
      </div>
    </div>
  );
}
