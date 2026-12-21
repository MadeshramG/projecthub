import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { resolveMediaUrl } from '../../utils/formatters';
import { PageLoader } from '../../components/ui/LoadingSkeleton';
import EmptyState from '../../components/ui/EmptyState';

export default function LeaderboardPage() {
  const [data, setData] = useState({ topStudents: [], topColleges: [] });
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    studentService
      .getLeaderboard()
      .then((res) => setData(res.data || { topStudents: [], topColleges: [] }))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading builder leaderboard..." />;

  const { topStudents = [], topColleges = [] } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-zinc-800 pb-6">
        <span className="inline-block border border-emerald-500 bg-emerald-950 px-3 py-1 text-xs font-bold uppercase text-emerald-400">
          Reputation & Impact
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-white">
          Student Builders Leaderboard
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Points are earned automatically from approved project submissions (+100), approved
          milestones (+25), 5-star reviews (+30), team collaboration (+20), and complete
          profiles (+15).
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="mb-4 text-lg font-bold text-white">Top Student Builders</h2>
          {topStudents.length === 0 ? (
            <EmptyState
              title="No Public Builders Ranked Yet"
              description="Students with public profiles appear here as they build and complete projects."
            />
          ) : (
            <div className="space-y-3">
              {topStudents.map((st, idx) => (
                <div
                  key={st._id}
                  className="card-surface flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center border text-sm font-black ${
                        idx === 0
                          ? 'border-emerald-400 bg-emerald-500 text-black'
                          : idx < 3
                            ? 'border-blue-500 bg-blue-600 text-white'
                            : 'border-zinc-700 bg-black text-zinc-300'
                      }`}
                    >
                      #{idx + 1}
                    </span>

                    {st.profilePicture?.url ? (
                      <img
                        src={resolveMediaUrl(st.profilePicture.url)}
                        alt={st.fullName}
                        className="h-11 w-11 border border-zinc-700 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center border border-zinc-700 bg-black text-sm font-bold text-white">
                        {st.fullName?.charAt(0)}
                      </div>
                    )}

                    <div>
                      <Link
                        to={`/portfolio/${st.portfolioSlug || st.user}`}
                        className="font-bold text-white hover:text-blue-400"
                      >
                        {st.fullName}
                      </Link>
                      <p className="text-xs text-zinc-400">
                        {st.collegeName} · {st.department}
                      </p>
                      {st.badges?.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {st.badges.map((b) => (
                            <span
                              key={b.code}
                              className="border border-blue-500/40 bg-blue-950 px-1.5 py-0.5 text-[10px] font-bold text-blue-300"
                            >
                              {b.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 sm:text-right">
                    <div>
                      <p className="text-xl font-extrabold text-emerald-400">
                        {st.points || 0} pts
                      </p>
                      {st.averageRating > 0 && (
                        <p className="text-xs text-zinc-400">Rating: {st.averageRating}/5</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-4 text-lg font-bold text-white">Top Colleges</h2>
          <div className="card-surface p-5">
            {topColleges.length === 0 ? (
              <p className="text-sm text-zinc-400">No college rankings yet.</p>
            ) : (
              <ul className="space-y-3">
                {topColleges.map((col, idx) => (
                  <li
                    key={col.collegeName}
                    className="flex items-center justify-between border border-zinc-800 bg-black px-3.5 py-3 text-xs"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate font-bold text-white">
                        #{idx + 1} {col.collegeName}
                      </p>
                      <p className="text-zinc-400">{col.buildersCount} ranked builder(s)</p>
                    </div>
                    <span className="shrink-0 font-extrabold text-blue-400">
                      {col.totalPoints} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
