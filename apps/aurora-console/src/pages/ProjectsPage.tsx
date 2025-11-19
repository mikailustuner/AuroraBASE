import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCreateProject, useProjects } from '../api/projects';

export const ProjectsPage = () => {
  const { data, isLoading } = useProjects();
  const { mutateAsync, isPending } = useCreateProject();
  const [form, setForm] = useState({ name: '', slug: '', description: '' });

  const create = async () => {
    await mutateAsync(form);
    setForm({ name: '', slug: '', description: '' });
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Projects</p>
          <h1 className="font-display text-3xl text-white">Aurora Fleets</h1>
          <p className="text-sm text-white/60">Launch, monitor, and configure all workspaces.</p>
        </div>
        <button onClick={create} disabled={isPending} className="neon-button w-full max-w-xs md:w-auto disabled:opacity-60">
          {isPending ? 'Provisioning…' : 'Provision Project'}
        </button>
      </header>

      <section className="glass-panel p-8">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-white">Blueprint</h2>
          <p className="text-sm text-white/60">Define the identity of your new project.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm text-white/60">Name</label>
            <input
              className="input-field"
              placeholder="Aurora Edge"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-white/60">Slug</label>
            <input
              className="input-field"
              placeholder="aurora-edge"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-white/60">Description</label>
            <input
              className="input-field"
              placeholder="Realtime analytics cluster"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Project Fleet</h2>
          <span className="text-xs text-white/50">{data?.length ?? 0} records</span>
        </div>
        {isLoading ? (
          <div className="glass-panel p-6 text-white/60">Loading projects…</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data?.map((project) => (
              <Link key={project.id} to={`/projects/${project.id}`} className="glow-card flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm uppercase tracking-widest text-white/50">{project.slug}</p>
                  <span className="rounded-2xl border border-white/10 px-3 py-1 text-xs capitalize text-white/70">{project.status}</span>
                </div>
                <h3 className="font-display text-2xl text-white">{project.name}</h3>
                <p className="text-sm text-white/60">Tap to open project cockpit</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};