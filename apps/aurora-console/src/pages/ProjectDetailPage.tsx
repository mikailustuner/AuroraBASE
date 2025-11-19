import { useParams, NavLink, Outlet } from 'react-router-dom';
import { useProjectConfig } from '../api/projects';

const tabs = [
  { id: 'config', label: 'Configuration', path: '' },
  { id: 'auth-users', label: 'Auth Users', path: '/auth/users' },
  { id: 'auth-providers', label: 'Auth Providers', path: '/auth/providers' },
  { id: 'rls-policies', label: 'RLS Policies', path: '/auth/policies' },
  { id: 'realtime', label: 'Realtime Channels', path: '/realtime/channels' },
  { id: 'functions', label: 'Edge Functions', path: '/functions' },
];

export const ProjectDetailPage = () => {
  const { id } = useParams();
  const { data, isLoading } = useProjectConfig(id ?? '');

  if (!id) return <p>Project ID missing.</p>;
  if (isLoading) return <div className="glass-panel p-6 text-white/60">Loading project…</div>;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-[0.35em] text-white/40">Project</p>
        <h1 className="font-display text-3xl text-white">{data?.projectSlug || id}</h1>
        <p className="text-sm text-white/60">Manage project channels, auth, storage, and automation states.</p>
      </header>

      <div className="rounded-3xl border border-white/10 bg-white/5 p-2">
        <nav className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <NavLink
              key={tab.id}
              to={`/projects/${id}${tab.path}`}
              end={tab.path === ''}
              className={({ isActive }) =>
                `flex-1 min-w-[150px] rounded-2xl px-4 py-2 text-center text-sm transition ${
                  isActive ? 'bg-white/15 text-white shadow-inner-card' : 'text-white/60 hover:bg-white/5'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="glass-panel p-6">
        <Outlet />
      </div>
    </div>
  );
};

export const ProjectConfigTab = () => {
  const { id } = useParams();
  const { data, isLoading } = useProjectConfig(id ?? '');

  if (isLoading) return <div className="text-white/60">Loading configuration…</div>;
  if (!data) return <p className="text-white/60">Project not found.</p>;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="glow-card">
          <h2 className="text-lg font-semibold text-white">Endpoints</h2>
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">Access grid</p>
          <ul className="mt-4 space-y-2 text-sm text-white/70">
            <li>API: {data.apiUrl}</li>
            <li>GraphQL: {data.graphqlUrl}</li>
            <li>Auth: {data.authUrl}</li>
            <li>Storage: {data.storageUrl}</li>
            <li>Realtime: {data.realtimeUrl}</li>
          </ul>
        </div>
        <div className="glow-card">
          <h2 className="text-lg font-semibold text-white">Keys</h2>
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">Sensitive</p>
          <div className="mt-4 space-y-4 font-mono text-xs text-white/80">
            <div>
              <p className="mb-1 text-white/50">Anon Key</p>
              <code className="block break-all rounded-2xl border border-white/10 bg-black/30 p-3">{data.anonKey}</code>
            </div>
            <div>
              <p className="mb-1 text-white/50">Service Key</p>
              <code className="block break-all rounded-2xl border border-white/10 bg-black/30 p-3">{data.serviceKey}</code>
            </div>
          </div>
        </div>
      </div>
      <section className="glow-card">
        <h2 className="text-lg font-semibold text-white">Client Config JSON</h2>
        <p className="text-xs uppercase tracking-[0.3em] text-white/50">Reference</p>
        <pre className="mt-4 max-h-96 overflow-auto rounded-2xl border border-white/10 bg-black/40 p-4 text-xs text-white/80">
          {JSON.stringify(data, null, 2)}
        </pre>
      </section>
    </div>
  );
};