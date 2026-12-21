import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StudentPortfolioPage from '../public/StudentPortfolioPage';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function StudentPortfolioShortcutPage() {
  const { user, profile } = useAuth();
  const [slug, setSlug] = useState(profile?.portfolioSlug || user?._id);
  const [loading, setLoading] = useState(!profile?.portfolioSlug);
  const toast = useToast();

  useEffect(() => {
    if (!profile?.portfolioSlug) {
      studentService
        .getMyProfile()
        .then((res) => {
          setSlug(res.data?.profile?.portfolioSlug || user?._id);
        })
        .finally(() => setLoading(false));
    } else {
      setSlug(profile.portfolioSlug);
      setLoading(false);
    }
  }, [profile?.portfolioSlug, user?._id]);

  if (loading) return <PageLoader label="Loading your portfolio..." />;

  const publicUrl = `${window.location.origin}/portfolio/${slug}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success('Public portfolio URL copied!');
    } catch {
      toast.info(publicUrl);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase text-blue-400">Public Portfolio Link</p>
          <p className="break-all text-sm font-medium text-zinc-200">{publicUrl}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={copyLink} className="btn-secondary py-2 text-xs">
            Copy URL
          </button>
          <Link to={`/portfolio/${slug}`} target="_blank" className="btn-primary py-2 text-xs">
            Open Public View
          </Link>
        </div>
      </div>

      <div className="-mx-4 sm:-mx-6 lg:-mx-8">
        <StudentPortfolioPage slugOverride={slug} />
      </div>
    </div>
  );
}
