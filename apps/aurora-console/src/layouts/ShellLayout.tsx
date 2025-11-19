import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '../contexts/AuthContext';

type IconProps = {
  className?: string;
};

type NavItem = {
  label: string;
  to: string;
  icon: (props: IconProps) => JSX.Element;
  children?: { label: string; to: string }[];
};

const IconDashboard = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <path
      d="M4 13.5V19a1 1 0 001 1h4v-6.5H4zm6 0V20h10a1 1 0 001-1v-5.5H10zm10-2V5a1 1 0 00-1-1h-5v7.5h6zM12 4H5a1 1 0 00-1 1v6.5h8V4z"
      fill="currentColor"
    />
  </svg>
);

const IconDatabase = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <ellipse cx="12" cy="5.5" rx="7.5" ry="3.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M4.5 9V6.5c0 2 3.4 3.5 7.5 3.5s7.5-1.5 7.5-3.5V9" stroke="currentColor" strokeWidth="1.5" />
    <path d="M4.5 14V11.5c0 2 3.4 3.5 7.5 3.5s7.5-1.5 7.5-3.5V14" stroke="currentColor" strokeWidth="1.5" />
    <path d="M4.5 18.5v-2c0 2 3.4 3.5 7.5 3.5s7.5-1.5 7.5-3.5v2" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const IconStorage = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <path d="M3 7h18v10H3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" />
    <path d="M7 14h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const IconShield = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <path
      d="M12 3l7 3v5.5c0 3.5-2.4 6.8-5.8 8.3a2 2 0 01-1.4 0C8.4 18.3 6 15 6 11.5V6l6-3z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M9.5 11.5l2 2 3-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconLightning = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <path
      d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);

const IconFunctions = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <path d="M7 7l-4 5 4 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M17 7l4 5-4 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M13 4l-2 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const IconProjects = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <path
      d="M6 5h12v4H6zM4 9h16v10H4z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <path d="M9 13h6M9 16h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const IconSettings = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={clsx('h-5 w-5 text-plasma-400', className)}>
    <path
      d="M10.5 2.5h3l.6 2.4a2 2 0 001.7 1.5l2.4.3v3l-2.4.6a2 2 0 00-1.5 1.7l-.3 2.4h-3l-.6-2.4a2 2 0 00-1.7-1.5L5.7 9.7v-3l2.4-.6a2 2 0 001.5-1.7l.3-2.4z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3.25" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: IconDashboard },
  {
    label: 'Database',
    to: '/database',
    icon: IconDatabase,
    children: [
      { label: 'SQL Editor', to: '/database/sql' },
      { label: 'Table Editor', to: '/database/tables' },
      { label: 'Schema', to: '/database/schema' },
    ],
  },
  { label: 'Storage', to: '/storage', icon: IconStorage },
  {
    label: 'Authentication',
    to: '/auth',
    icon: IconShield,
    children: [
      { label: 'Users', to: '/auth/users' },
      { label: 'Providers', to: '/auth/providers' },
      { label: 'Policies', to: '/auth/policies' },
    ],
  },
  { label: 'Realtime', to: '/realtime', icon: IconLightning },
  { label: 'Edge Functions', to: '/functions', icon: IconFunctions },
  { label: 'Projects', to: '/projects', icon: IconProjects },
  { label: 'Settings', to: '/settings', icon: IconSettings },
];

const quickActions = [
  { label: 'New Project', badge: 'Shift + P' },
  { label: 'Invite User', badge: 'Shift + U' },
  { label: 'Command', badge: '⌘ K' },
];

export const ShellLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const { user, logout } = useAuth();
  const location = useLocation();

  const toggleExpanded = (path: string) => {
    setExpandedItems((prev) => (prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]));
  };

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const initials = useMemo(() => user?.username?.slice(0, 2).toUpperCase() || 'AU', [user?.username]);

  return (
    <div className="relative flex min-h-screen bg-carbon-950 text-white">
      <div className="pointer-events-none absolute inset-0 opacity-80 mix-blend-screen bg-aurora-gradient" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(76,126,255,0.15),_transparent_45%)]" />
      <aside
        className={clsx(
          'relative z-10 flex flex-col border-r border-white/5 bg-slate-950/40 backdrop-blur-3xl transition-all duration-300',
          sidebarOpen ? 'w-72' : 'w-24',
        )}
      >
        <div className="flex items-center justify-between px-6 py-6">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-plasma-500/70 to-aurora-500/70 text-2xl font-bold shadow-glow">
              A
            </div>
            {sidebarOpen && (
              <div>
                <p className="text-sm uppercase tracking-widest text-white/60">Aurora</p>
                <p className="font-display text-xl font-semibold text-white">Control</p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="hidden rounded-xl border border-white/10 p-2 text-white/70 transition hover:border-plasma-500/50 hover:text-white md:block"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? '⟨' : '⟩'}
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 pb-6">
          {navItems.map((item) => {
            const hasChildren = item.children && item.children.length > 0;
            const expanded = expandedItems.includes(item.to);
            const active = isActive(item.to);
            const Icon = item.icon;

            return (
              <div key={item.to}>
                {hasChildren ? (
                  <>
                    <button
                      onClick={() => toggleExpanded(item.to)}
                      className={clsx(
                        'group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all',
                        active
                          ? 'bg-white/10 text-white shadow-inner-card'
                          : 'text-white/70 hover:bg-white/5 hover:text-white',
                      )}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/5 text-plasma-400">
                        <Icon />
                      </span>
                      {sidebarOpen && (
                        <>
                          <span className="flex-1 text-left">{item.label}</span>
                          <span
                            className={clsx(
                              'text-xs text-white/50 transition-transform duration-300',
                              expanded && 'rotate-90',
                            )}
                          >
                            ▸
                          </span>
                        </>
                      )}
                    </button>
                    {sidebarOpen && expanded && (
                      <div className="ml-14 space-y-1 border-l border-white/5 py-2 pl-4">
                        {item.children!.map((child) => (
                          <NavLink
                            key={child.to}
                            to={child.to}
                            className={({ isActive }) =>
                              clsx(
                                'block rounded-xl px-3 py-2 text-sm transition-colors',
                                isActive
                                  ? 'bg-plasma-500/15 text-plasma-200'
                                  : 'text-white/60 hover:bg-white/5 hover:text-white',
                              )
                            }
                          >
                            {child.label}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      clsx(
                        'group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all',
                        isActive ? 'bg-white/10 text-white shadow-inner-card' : 'text-white/70 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/5 text-plasma-400">
                      <Icon />
                    </span>
                    {sidebarOpen && <span>{item.label}</span>}
                  </NavLink>
                )}
              </div>
            );
          })}
        </nav>

        <div className="px-6 pb-6">
          <div className="rounded-3xl border border-white/5 bg-white/5 p-4 text-white/70">
            <p className="text-sm font-medium text-white">Aurora Status</p>
            <p className="text-xs text-white/50">All systems operational</p>
            <div className="mt-3 h-1.5 rounded-full bg-white/10">
              <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-plasma-500 to-aurora-500 animate-slow-pulse" />
            </div>
          </div>
        </div>
      </aside>

      <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
        <header className="flex h-20 items-center justify-between border-b border-white/5 bg-slate-950/30 px-6 backdrop-blur-2xl">
          <div className="flex flex-1 items-center gap-4">
            <button
              className="rounded-2xl border border-white/10 bg-white/5 p-3 text-white/70 transition hover:text-white md:hidden"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle sidebar"
            >
              ☰
            </button>
            <div className="hidden w-full max-w-lg items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/60 shadow-inner lg:flex">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-white/40">
                <path
                  d="M15.5 15.5L20 20M17 10.5A6.5 6.5 0 104 10.5a6.5 6.5 0 0013 0z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <input
                className="w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
                placeholder="Search projects, tables, or commands"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            {quickActions.map((action) => (
              <button
                key={action.label}
                className="hidden rounded-2xl border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:border-plasma-500/40 hover:text-white xl:flex"
              >
                <span>{action.label}</span>
                <span className="ml-2 rounded-xl bg-white/10 px-2 py-0.5 text-xs text-white/40">{action.badge}</span>
              </button>
            ))}
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2">
              <div>
                <p className="text-sm font-medium text-white">{user?.username}</p>
                <p className="text-xs text-white/50">Administrator</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-plasma-500/30 to-aurora-500/30 font-semibold text-white">
                {initials}
              </div>
            </div>
            <button onClick={logout} className="neon-button hidden md:inline-flex text-sm">
              Logout
            </button>
          </div>
        </header>

        <main className="relative flex-1 overflow-y-auto px-6 py-10 lg:px-10">
          <div className="pointer-events-none absolute inset-0 opacity-30">
            <div className="h-full w-full bg-[radial-gradient(circle_500px_at_20%_20%,rgba(76,126,255,0.15),transparent)]" />
          </div>
          <div className="relative z-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};