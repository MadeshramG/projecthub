import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_DASHBOARD_HOME } from '../utils/constants';
import NotificationDropdown from '../components/common/NotificationDropdown';
import GlobalSearchModal from '../components/common/GlobalSearchModal';

export default function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-emerald-400 font-bold' : 'text-zinc-300 hover:text-blue-400'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-black text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-black/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center border border-blue-500 bg-blue-600 text-xs font-black tracking-tight text-white">
              PH
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Project<span className="text-emerald-400">Hub</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <NavLink to="/projects" className={navLinkClass}>
              Explore Projects
            </NavLink>
            <NavLink to="/find-teammates" className={navLinkClass}>
              Find Teammates
            </NavLink>
            <NavLink to="/leaderboard" className={navLinkClass}>
              Leaderboard
            </NavLink>
            <NavLink to="/verify-certificate" className={navLinkClass}>
              Verify Cert
            </NavLink>
            <NavLink to="/faq" className={navLinkClass}>
              FAQ
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="btn-secondary px-3 py-2 text-xs"
            >
              Search [Ctrl+K]
            </button>
            {isAuthenticated ? (
              <>
                <NotificationDropdown />
                <Link
                  to={ROLE_DASHBOARD_HOME[user.role] || '/'}
                  className="btn-primary py-2 text-xs sm:text-sm"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary py-2 text-xs sm:text-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary py-2">
                  Join ProjectHub
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="btn-secondary px-3 py-1.5 text-xs md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <Link
                to="/projects"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-zinc-200"
              >
                Explore Projects
              </Link>
              <Link
                to="/find-teammates"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-zinc-200"
              >
                Find Teammates
              </Link>
              <Link
                to="/faq"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-zinc-200"
              >
                FAQ
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-zinc-200"
              >
                Contact
              </Link>
              <div className="mt-2 flex flex-col gap-2 border-t border-zinc-800 pt-3">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={ROLE_DASHBOARD_HOME[user.role] || '/'}
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary w-full"
                    >
                      Dashboard
                    </Link>
                    <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="btn-secondary w-full"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary w-full"
                    >
                      Join ProjectHub
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-zinc-800 bg-zinc-950 text-zinc-400">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div>
            <span className="text-lg font-extrabold text-white">
              Project<span className="text-emerald-400">Hub</span>
            </span>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Discover Opportunities. Build Together. Grow Together. Connecting college builders
              with startups, companies, and real-world software engineering challenges.
            </p>
          </div>
          <div>
            <h5 className="text-sm font-semibold uppercase tracking-wider text-blue-400">
              Platform
            </h5>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/projects" className="hover:text-emerald-400">
                  Explore Projects
                </Link>
              </li>
              <li>
                <Link to="/find-teammates" className="hover:text-emerald-400">
                  Find Teammates
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-emerald-400">
                  Student Sign Up
                </Link>
              </li>
              <li>
                <Link to="/register?role=organization" className="hover:text-emerald-400">
                  Organization Sign Up
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h5 className="text-sm font-semibold uppercase tracking-wider text-blue-400">
              Resources
            </h5>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/faq" className="hover:text-emerald-400">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-emerald-400">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h5 className="text-sm font-semibold uppercase tracking-wider text-blue-400">
              Legal
            </h5>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/terms" className="hover:text-emerald-400">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-emerald-400">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-zinc-800 py-5 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} ProjectHub. Built for real-world student collaboration.
        </div>
      </footer>
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
