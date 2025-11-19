import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useProjects } from '../api/projects';
import { api } from '../api/client';
import { useAuth } from '../contexts/AuthContext';

const STATUS_COLORS: Record<string, string> = {
  ready: '#35e8ff',
  provisioning: '#ff4ecd',
  error: '#ff8f1f',
  paused: '#4c7eff',
};

const QUICK_ACTIONS = [
  { title: 'Launch Project', subtitle: 'Provision new Aurora stack', emoji: '🚀' },
  { title: 'Open SQL Lab', subtitle: 'Query & debug instantly', emoji: '🧪' },
  { title: 'Upload Assets', subtitle: 'Manage storage buckets', emoji: '📤' },
];

export const DashboardPage = () => {
  const { isAuthenticated } = useAuth();
  const { data: projects, isLoading: projectsLoading } = useProjects();

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const response = await api.get('/health');
      return response.data;
    },
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 401 || error?.response?.status === 429) {
        return false;
      }
      return failureCount < 1;
    },
    enabled: isAuthenticated,
    staleTime: 60000,
  });

  const projectStatusData = useMemo(() => {
    if (!projects) return [];
    const tallied = projects.reduce((acc: Record<string, number>, project: any) => {
      acc[project.status] = (acc[project.status] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(tallied).map(([name, value]) => ({
      name,
      value,
      color: STATUS_COLORS[name] || '#608fff',
    }));
  }, [projects]);

  const overviewCards = [
    {
      title: 'Total Projects',
      subtitle: 'Across all regions',
      value: projects?.length || 0,
      badge: 'Live',
      accent: 'from-plasma-500/40 to-aurora-500/10',
    },
    {
      title: 'Active Projects',
      subtitle: 'Ready for traffic',
      value: projects?.filter((p: any) => p.status === 'ready').length || 0,
      badge: 'Ready',
      accent: 'from-emerald-500/40 to-emerald-500/5',
    },
    {
      title: 'Provisioning',
      subtitle: 'In automation queue',
      value: projects?.filter((p: any) => p.status === 'provisioning').length || 0,
      badge: 'Automation',
      accent: 'from-amber-400/50 to-magenta-500/10',
    },
    {
      title: 'System Health',
      subtitle: 'Control plane status',
      value: health?.status === 'ok' ? 'Optimal' : 'Degraded',
      badge: health?.status === 'ok' ? '99.99%' : 'Investigate',
      accent: 'from-plasma-500/30 to-magenta-500/20',
    },
  ];

  const recentProjects = projects?.slice(0, 5) ?? [];

  const statusChipClass = (status: string) => {
    switch (status) {
      case 'ready':
        return 'bg-emerald-400/10 text-emerald-300 border border-emerald-400/30';
      case 'provisioning':
        return 'bg-amber-400/10 text-amber-300 border border-amber-400/30';
      default:
        return 'bg-rose-400/10 text-rose-300 border border-rose-400/30';
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Aurora Control</p>
          <h1 className="font-display text-4xl font-semibold text-white">Mission Control</h1>
          <p className="text-sm text-white/60">Realtime snapshot of your projects, health, and automation.</p>
        </div>
        <div className="flex gap-3">
          <button className="neon-button">Create project</button>
          <button className="rounded-2xl border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:border-plasma-500/40 hover:text-white">
            View logs
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        {overviewCards.map((card) => (
          <div key={card.title} className="relative overflow-hidden rounded-3xl border border-white/5 bg-white/5 p-6 shadow-inner-card">
            <div className={`absolute inset-0 bg-gradient-to-br ${card.accent} opacity-30`} />
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-white/50">{card.title}</p>
                <p className="mt-4 font-display text-4xl text-white">{card.value}</p>
                <p className="text-sm text-white/60">{card.subtitle}</p>
              </div>
              <span className="rounded-2xl border border-white/10 px-3 py-1 text-xs text-white/60">{card.badge}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="glass-panel col-span-1 lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
            <div>
              <p className="text-sm uppercase tracking-widest text-white/50">Status</p>
              <h2 className="font-display text-2xl text-white">Project Distribution</h2>
            </div>
            <span className="rounded-xl bg-white/5 px-3 py-1 text-xs text-white/60">Realtime</span>
          </div>
          <div className="px-6 py-8">
            {projectsLoading ? (
              <div className="flex h-64 flex-col items-center justify-center gap-3 text-white/60">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-plasma-500" />
                Loading status matrix…
              </div>
            ) : projectStatusData.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={projectStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {projectStatusData.map((entry, index) => (
                        <Cell key={`cell-${entry.name}-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(5,6,11,0.85)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        padding: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-4">
                  {projectStatusData.map((entry) => (
                    <div key={entry.name} className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium capitalize text-white">{entry.name}</p>
                        <p className="text-xs text-white/60">Projects</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-display text-white">{entry.value}</span>
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{
                            backgroundColor: entry.color,
                            boxShadow: `0 0 12px ${entry.color}`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center gap-2 text-white/60">No project data yet</div>
            )}
          </div>
        </section>

        <section className="glass-panel">
          <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
            <div>
              <p className="text-sm uppercase tracking-widest text-white/50">Timeline</p>
              <h2 className="font-display text-2xl text-white">Recent Projects</h2>
            </div>
            <span className="rounded-xl bg-white/5 px-3 py-1 text-xs text-white/60">{recentProjects.length} entries</span>
          </div>
          <div className="space-y-3 px-6 py-5">
            {projectsLoading ? (
              <div className="text-white/60">Fetching deployments…</div>
            ) : recentProjects.length ? (
              recentProjects.map((project: any) => (
                <div
                  key={project.id}
                  className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-white">{project.name}</p>
                    <p className="text-xs text-white/50">{project.slug}</p>
                  </div>
                  <span className={`rounded-2xl px-3 py-1 text-xs capitalize ${statusChipClass(project.status)}`}>
                    {project.status}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-white/50">No recent deployments</p>
            )}
          </div>
        </section>
      </div>

      <section className="glass-panel">
        <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
          <div>
            <p className="text-sm uppercase tracking-widest text-white/50">Actions</p>
            <h2 className="font-display text-2xl text-white">Quick Launchpad</h2>
          </div>
          <span className="text-xs text-white/60">Boost productivity</span>
        </div>
        <div className="grid grid-cols-1 gap-4 px-6 py-6 md:grid-cols-3">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.title}
              className="glow-card text-left"
              type="button"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-2xl">{action.emoji}</div>
              <p className="mt-4 text-lg font-semibold text-white">{action.title}</p>
              <p className="text-sm text-white/60">{action.subtitle}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
