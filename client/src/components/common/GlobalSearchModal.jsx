import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { addonsService } from '../../services/addonsService';
import { useDebounce } from '../../hooks/useDebounce';

export default function GlobalSearchModal({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ projects: [], students: [], organizations: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const debouncedQuery = useDebounce(query, 250);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults({ projects: [], students: [], organizations: [] });
      return;
    }
    let active = true;
    setLoading(true);
    addonsService
      .globalSearch(debouncedQuery)
      .then((res) => {
        if (active) setResults(res.data || { projects: [], students: [], organizations: [] });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  if (!open) return null;

  const hasAny =
    results.projects.length > 0 ||
    results.students.length > 0 ||
    results.organizations.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/85 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl border border-blue-500/60 bg-zinc-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-800 p-4">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, skills, students, or organizations..."
            className="input-field flex-1"
          />
          <button type="button" onClick={onClose} className="btn-secondary px-3 py-2 text-xs">
            ESC
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-4">
          {!query.trim() ? (
            <p className="py-8 text-center text-xs text-zinc-400">
              Type a project title, technology (e.g. React, Python), student name, or
              organization.
            </p>
          ) : loading ? (
            <p className="py-8 text-center text-xs text-blue-400">Searching ProjectHub...</p>
          ) : !hasAny ? (
            <p className="py-8 text-center text-xs text-zinc-400">
              No matching projects, students, or organizations found.
            </p>
          ) : (
            <div className="space-y-5">
              {results.projects.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-blue-400">
                    Projects ({results.projects.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.projects.map((p) => (
                      <Link
                        key={p._id}
                        to={`/projects/${p._id}`}
                        onClick={onClose}
                        className="flex items-center justify-between border border-zinc-800 bg-black px-3 py-2.5 text-sm hover:border-blue-500"
                      >
                        <span className="font-semibold text-white">{p.title}</span>
                        <span className="text-xs text-emerald-400">{p.category}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.students.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Students ({results.students.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.students.map((st) => (
                      <Link
                        key={st._id}
                        to={`/portfolio/${st.portfolioSlug || st.user}`}
                        onClick={onClose}
                        className="flex items-center justify-between border border-zinc-800 bg-black px-3 py-2.5 text-sm hover:border-emerald-500"
                      >
                        <span className="font-semibold text-white">{st.fullName}</span>
                        <span className="text-xs text-zinc-400">{st.collegeName}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.organizations.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-blue-400">
                    Organizations ({results.organizations.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.organizations.map((org) => (
                      <Link
                        key={org._id}
                        to={`/organizations/${org.user}`}
                        onClick={onClose}
                        className="flex items-center justify-between border border-zinc-800 bg-black px-3 py-2.5 text-sm hover:border-blue-500"
                      >
                        <span className="font-semibold text-white">{org.organizationName}</span>
                        <span className="text-xs text-emerald-400">
                          {org.isVerified ? 'Verified · ' : ''}
                          {org.organizationType}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
