import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { workspaceService } from '../../services/workspaceService';
import { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, resolveMediaUrl } from '../../utils/formatters';
import { PageLoader } from '../../components/ui/LoadingSkeleton';
import EmptyState from '../../components/ui/EmptyState';

export default function StudentPortfolioPage({ slugOverride }) {
  const { slug: paramSlug } = useParams();
  const slug = slugOverride || paramSlug;
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [portfolio, setPortfolio] = useState(null);
  const [completedProjects, setCompletedProjects] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [issuedCertificates, setIssuedCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await studentService.getPublicPortfolio(slug);
        if (active) {
          setPortfolio(res.data.portfolio);
          setCompletedProjects(res.data.completedProjects || []);
          setReviews(res.data.reviews || []);
          setIssuedCertificates(res.data.issuedCertificates || []);
        }
      } catch (err) {
        if (active) setErrorMsg(extractErrorMessage(err, 'Portfolio unavailable.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/portfolio/${portfolio.portfolioSlug || slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Public portfolio URL copied to clipboard!');
    } catch {
      toast.info(shareUrl);
    }
  };

  const handleReportReview = async (reviewId) => {
    const reason = window.prompt('Reason for reporting this review:');
    if (!reason || reason.trim().length < 5) return;
    try {
      await workspaceService.createReport({
        targetType: 'REVIEW',
        targetId: reviewId,
        reason: reason.trim(),
      });
      toast.success('Review reported to administrators.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading public portfolio..." />;
  if (errorMsg || !portfolio) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title="Portfolio Unavailable"
          description={errorMsg || 'This portfolio could not be found.'}
          action={
            <Link to="/projects" className="btn-primary">
              Explore Projects
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="card-surface overflow-hidden">
        <div className="h-32 border-b border-zinc-800 bg-gradient-to-r from-black via-blue-950 to-emerald-950" />
        <div className="px-6 pb-8 sm:px-8">
          <div className="-mt-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex items-end gap-4">
              {portfolio.profilePicture?.url ? (
                <img
                  src={resolveMediaUrl(portfolio.profilePicture.url)}
                  alt={portfolio.fullName}
                  className="h-24 w-24 border-4 border-zinc-950 bg-black object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center border-4 border-zinc-950 bg-blue-600 text-3xl font-extrabold text-white">
                  {portfolio.fullName?.charAt(0)}
                </div>
              )}
              <div className="pb-1">
                <h1 className="text-2xl font-extrabold text-white">{portfolio.fullName}</h1>
                <p className="text-sm text-zinc-400">
                  {portfolio.collegeName} · {portfolio.department} ({portfolio.academicYear})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {portfolio.points > 0 && (
                <span className="border border-blue-500 bg-blue-950 px-3 py-2 text-xs font-bold text-blue-300">
                  {portfolio.points} pts
                </span>
              )}
              {portfolio.averageRating > 0 && (
                <span className="border border-emerald-500/60 bg-emerald-950 px-3 py-2 text-xs font-bold text-emerald-400">
                  Rating: {portfolio.averageRating}/5 ({portfolio.totalReviews} reviews)
                </span>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-primary no-print py-2 text-xs"
              >
                Print / Export PDF Resume
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="btn-secondary no-print py-2 text-xs"
              >
                Share Portfolio
              </button>
            </div>
          </div>

          {portfolio.bio && (
            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-zinc-300">{portfolio.bio}</p>
          )}

          {portfolio.badges?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {portfolio.badges.map((b) => (
                <span
                  key={b.code}
                  className="border border-emerald-500 bg-emerald-950 px-2.5 py-1 text-xs font-bold uppercase text-emerald-400"
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            {portfolio.githubUrl && (
              <a
                href={portfolio.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary py-1.5 text-xs"
              >
                GitHub
              </a>
            )}
            {portfolio.linkedinUrl && (
              <a
                href={portfolio.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary py-1.5 text-xs"
              >
                LinkedIn
              </a>
            )}
            {portfolio.portfolioUrl && (
              <a
                href={portfolio.portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary py-1.5 text-xs"
              >
                Website
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="card-surface mt-6 p-6">
        <h2 className="text-lg font-bold text-white">Technical Skills & Stack</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            ...(portfolio.technicalSkills || []),
            ...(portfolio.programmingLanguages || []),
            ...(portfolio.frameworks || []),
            ...(portfolio.toolsAndTechnologies || []),
          ].map((skill, idx) => (
            <span
              key={`${skill}-${idx}`}
              className="border border-blue-500/50 bg-black px-3 py-1.5 text-xs font-semibold text-blue-400"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* Approved Completed Projects */}
      <div className="mt-8">
        <h2 className="text-xl font-extrabold text-white">
          Verified Completed Projects ({completedProjects.length})
        </h2>
        {completedProjects.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No Approved Projects Yet"
              description="Only projects approved by project owners appear here."
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
            {completedProjects.map((sub) => (
              <div key={sub._id} className="card-surface flex flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="border border-emerald-500 bg-emerald-950 px-2.5 py-1 text-xs font-bold text-emerald-400">
                    Approved Completion
                  </span>
                  <span className="text-xs text-zinc-500">{formatDate(sub.reviewedAt)}</span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">
                  {sub.project?.title || 'Project'}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{sub.summary}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(sub.project?.requiredSkills || []).map((sk) => (
                    <span
                      key={sk}
                      className="border border-zinc-800 bg-black px-2 py-0.5 text-xs font-medium text-emerald-400"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex flex-wrap gap-4 border-t border-zinc-800 pt-4 text-xs">
                  {sub.githubRepoUrl && (
                    <a
                      href={sub.githubRepoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-blue-400 hover:underline"
                    >
                      Repository
                    </a>
                  )}
                  {sub.liveUrl && (
                    <a
                      href={sub.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-emerald-400 hover:underline"
                    >
                      Live Demo
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verifiable Completion Certificates */}
      {issuedCertificates.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-extrabold text-white">
            Verified ProjectHub Completion Certificates ({issuedCertificates.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {issuedCertificates.map((cert) => (
              <div key={cert._id} className="card-surface border-emerald-500/60 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="border border-emerald-500 bg-emerald-950 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-400">
                    Verified Credential
                  </span>
                  <span className="font-mono text-xs font-bold text-blue-400">
                    {cert.certificateCode}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-white">{cert.projectTitle}</h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Issued by {cert.issuerName} · {formatDate(cert.issuedAt)}
                </p>
                <Link
                  to={`/verify-certificate/${cert.certificateCode}`}
                  className="btn-secondary no-print mt-4 py-1.5 text-xs"
                >
                  Verify Credential
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Certificates & Reviews */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-white">Certificates & Achievements</h2>
          {portfolio.certificates?.length === 0 && portfolio.achievements?.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-400">No certificates added yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {(portfolio.certificates || []).map((c, i) => (
                <li key={i} className="border border-zinc-800 bg-black p-3.5">
                  <p className="text-sm font-bold text-white">{c.title}</p>
                  <p className="text-xs text-zinc-400">
                    {c.issuer} {c.issuedDate ? `· ${c.issuedDate}` : ''}
                  </p>
                </li>
              ))}
              {(portfolio.achievements || []).map((a, i) => (
                <li key={`ach-${i}`} className="border border-zinc-800 bg-black p-3.5">
                  <p className="text-sm font-bold text-white">{a.title}</p>
                  <p className="text-xs text-zinc-400">
                    {a.issuer} {a.year ? `· ${a.year}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-white">
            Ratings & Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-400">No reviews received yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="border border-zinc-800 bg-black p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{rev.reviewer?.name}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-emerald-400">{rev.rating}/5</span>
                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={() => handleReportReview(rev._id)}
                          className="no-print text-[11px] font-semibold text-rose-400 hover:underline"
                        >
                          Report
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-xs font-medium text-blue-400">{rev.project?.title}</p>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">{rev.feedback}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
