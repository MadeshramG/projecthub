import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from '../components/common/NotificationDropdown';
import GlobalSearchModal from '../components/common/GlobalSearchModal';

const SIDEBAR_MENUS = {
  STUDENT: [
    { label: 'Overview', to: '/student/dashboard' },
    { label: 'Explore Projects', to: '/projects' },
    { label: 'My Applications', to: '/student/applications' },
    { label: 'My Projects', to: '/student/projects' },
    { label: 'Find Teammates', to: '/find-teammates' },
    { label: 'Teams', to: '/student/teams' },
    { label: 'Portfolio', to: '/student/portfolio' },
    { label: 'Notifications', to: '/notifications' },
    { label: 'Settings', to: '/student/settings' },
  ],
  ORGANIZATION: [
    { label: 'Overview', to: '/organization/dashboard' },
    { label: 'Post Project', to: '/projects/new' },
    { label: 'My Projects', to: '/organization/projects' },
    { label: 'Applications', to: '/organization/applications' },
    { label: 'Team Management', to: '/organization/teams' },
    { label: 'Notifications', to: '/notifications' },
    { label: 'Organization Profile', to: '/organization/profile' },
    { label: 'Settings', to: '/organization/settings' },
  ],
  ADMIN: [
    { label: 'Overview', to: '/admin/dashboard' },
    { label: 'Users', to: '/admin/users' },
    { label: 'Organizations', to: '/admin/organizations' },
    { label: 'Verification Requests', to: '/admin/verifications' },
    { label: 'Projects', to: '/admin/projects' },
    { label: 'Reports', to: '/admin/reports' },
    { label: 'Analytics', to: '/admin/analytics' },
    { label: 'Settings', to: '/admin/settings' },
  ],
};

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user, logout } = useAuth();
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

  const items = SIDEBAR_MENUS[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderLinks = () => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `block border-l-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'border-emerald-400 bg-blue-600 text-white'
                : 'border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-emerald-400'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-black text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-zinc-800 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center border border-blue-500 bg-blue-600 text-xs font-black text-white">
              PH
            </div>
            <span className="text-lg font-extrabold text-white">
              Project<span className="text-emerald-400">Hub</span>
            </span>
          </Link>
        </div>

        {renderLinks()}

        <div className="border-t border-zinc-800 p-4">
          <div className="mb-3 border border-zinc-800 bg-black p-3">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <p className="truncate text-xs text-zinc-400">{user?.email}</p>
            <span className="mt-1.5 inline-block border border-emerald-500/50 bg-emerald-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-400">
              {user?.role}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary w-full justify-center py-2 text-xs"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/80"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-zinc-800 bg-zinc-950 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-5">
              <Link to="/" className="font-extrabold text-white">
                Project<span className="text-emerald-400">Hub</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                Close
              </button>
            </div>
            {renderLinks()}
            <div className="border-t border-zinc-800 p-4">
              <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-zinc-800 bg-black/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn-secondary px-3 py-1.5 text-xs lg:hidden"
              aria-label="Open sidebar"
            >
              Menu
            </button>
            <Link
              to="/projects"
              className="hidden text-sm font-semibold text-zinc-300 hover:text-blue-400 sm:inline-flex"
            >
              Marketplace
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="btn-secondary hidden px-3 py-2 text-xs sm:inline-flex"
            >
              Search [Ctrl+K]
            </button>
            <NotificationDropdown />
            {user?.role === 'STUDENT' && (
              <Link to="/projects/new" className="btn-primary py-2 text-xs sm:text-sm">
                Publish Idea
              </Link>
            )}
            {user?.role === 'ORGANIZATION' && (
              <Link to="/projects/new" className="btn-primary py-2 text-xs sm:text-sm">
                Post Project
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
