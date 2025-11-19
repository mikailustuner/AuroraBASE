import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectAuthApi } from '../api/project-auth';

const PROVIDER_TYPES = ['google', 'github', 'discord', 'twitter', 'facebook'];

export const AuthProvidersPage = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    type: 'google',
    providerId: '',
    clientId: '',
    clientSecret: '',
    enabled: true,
  });

  if (!projectId) {
    return (
      <div className="glass-panel p-6 text-white/70">
        Please select a project first.{' '}
        <button onClick={() => navigate('/projects')} className="text-plasma-300 underline-offset-4 hover:underline">
          Go to Projects
        </button>
      </div>
    );
  }

  const { data: providers, isLoading } = useQuery({
    queryKey: ['project-auth-providers', projectId],
    queryFn: async () => {
      const response = await projectAuthApi.listProviders(projectId);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: { type: string; providerId: string; enabled: boolean; config: Record<string, any> }) =>
      projectAuthApi.createProvider(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-auth-providers', projectId] });
      toast.success('Provider created successfully');
      setShowCreateForm(false);
      setFormData({ type: 'google', providerId: '', clientId: '', clientSecret: '', enabled: true });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create provider');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ providerId, enabled }: { providerId: string; enabled: boolean }) =>
      projectAuthApi.updateProvider(projectId, providerId, { enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-auth-providers', projectId] });
      toast.success('Provider updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (providerId: string) => projectAuthApi.deleteProvider(projectId, providerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-auth-providers', projectId] });
      toast.success('Provider deleted');
    },
  });

  const handleCreate = () => {
    if (!formData.providerId || !formData.clientId || !formData.clientSecret) {
      toast.error('All fields are required');
      return;
    }
    createMutation.mutate({
      type: formData.type,
      providerId: formData.providerId,
      enabled: formData.enabled,
      config: {
        clientId: formData.clientId,
        clientSecret: formData.clientSecret,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Auth</p>
          <h1 className="font-display text-3xl text-white">Providers</h1>
          <p className="text-sm text-white/60">Configure OAuth providers with live toggles.</p>
        </div>
        <button onClick={() => setShowCreateForm(!showCreateForm)} className="neon-button w-full max-w-xs md:w-auto">
          {showCreateForm ? 'Close form' : 'Add provider'}
        </button>
      </div>

      {showCreateForm && (
        <div className="glass-panel p-6 space-y-4">
          <h2 className="text-xl font-semibold text-white">Add OAuth Provider</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm text-white/60">Provider Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="input-field"
              >
                {PROVIDER_TYPES.map((type) => (
                  <option key={type} value={type} className="bg-slate-900">
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm text-white/60">Provider ID</label>
              <input
                type="text"
                value={formData.providerId}
                onChange={(e) => setFormData({ ...formData, providerId: e.target.value })}
                className="input-field"
                placeholder="my-google-provider"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-white/60">Client ID</label>
              <input
                type="text"
                value={formData.clientId}
                onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                className="input-field"
                placeholder="OAuth Client ID"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-white/60">Client Secret</label>
              <input
                type="password"
                value={formData.clientSecret}
                onChange={(e) => setFormData({ ...formData, clientSecret: e.target.value })}
                className="input-field"
                placeholder="OAuth Client Secret"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-white/70">
              <input
                type="checkbox"
                checked={formData.enabled}
                onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                className="rounded border-white/20 bg-transparent"
              />
              Enabled
            </label>
          </div>
          <button onClick={handleCreate} disabled={createMutation.isPending} className="neon-button disabled:opacity-60">
            {createMutation.isPending ? 'Creating…' : 'Create provider'}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="glass-panel p-6 text-white/60">Loading providers…</div>
      ) : (
        <div className="glass-panel p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-white/50">
              <tr>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Type</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Provider ID</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Status</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {providers && providers.length > 0 ? (
                providers.map((provider: any) => (
                  <tr key={provider.id} className="text-white/80">
                    <td className="px-6 py-4 capitalize">{provider.provider_type}</td>
                    <td className="px-6 py-4">{provider.provider_id}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-2xl px-3 py-1 text-xs ${
                          provider.enabled ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/10 text-white/50'
                        }`}
                      >
                        {provider.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-3">
                        <button
                          onClick={() => toggleMutation.mutate({ providerId: provider.provider_id, enabled: !provider.enabled })}
                          className="text-plasma-300 hover:text-white"
                        >
                          {provider.enabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete provider ${provider.provider_id}?`)) {
                              deleteMutation.mutate(provider.provider_id);
                            }
                          }}
                          className="text-rose-300 hover:text-rose-200"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-6 text-center text-white/60">
                    No providers configured. Add one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

