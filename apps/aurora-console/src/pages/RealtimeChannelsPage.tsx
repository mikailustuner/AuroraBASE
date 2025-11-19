import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectAuthApi } from '../api/project-auth';

export const RealtimeChannelsPage = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({ channelId: '', name: '' });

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

  const { data: channels, isLoading } = useQuery({
    queryKey: ['project-realtime-channels', projectId],
    queryFn: async () => {
      const response = await projectAuthApi.listChannels(projectId);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: { channelId: string; name: string }) => projectAuthApi.createChannel(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-realtime-channels', projectId] });
      toast.success('Channel created successfully');
      setShowCreateForm(false);
      setFormData({ channelId: '', name: '' });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create channel');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (channelId: string) => projectAuthApi.deleteChannel(projectId, channelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-realtime-channels', projectId] });
      toast.success('Channel deleted');
    },
  });

  const handleCreate = () => {
    if (!formData.channelId || !formData.name) {
      toast.error('Channel ID and name are required');
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Realtime</p>
          <h1 className="font-display text-3xl text-white">Channels</h1>
          <p className="text-sm text-white/60">Monitor websocket presence and subscriptions.</p>
        </div>
        <button onClick={() => setShowCreateForm(!showCreateForm)} className="neon-button w-full max-w-xs md:w-auto">
          {showCreateForm ? 'Close form' : 'Create channel'}
        </button>
      </div>

      {showCreateForm && (
        <div className="glass-panel p-6 space-y-4">
          <h2 className="text-xl font-semibold text-white">Create Channel</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm text-white/60">Channel ID</label>
              <input
                type="text"
                value={formData.channelId}
                onChange={(e) => setFormData({ ...formData, channelId: e.target.value })}
                className="input-field"
                placeholder="my-channel"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-white/60">Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
                placeholder="My Channel"
              />
            </div>
          </div>
          <button onClick={handleCreate} disabled={createMutation.isPending} className="neon-button disabled:opacity-60">
            {createMutation.isPending ? 'Creating…' : 'Create channel'}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="glass-panel p-6 text-white/60">Loading channels…</div>
      ) : (
        <div className="glass-panel p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-white/50">
              <tr>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Channel ID</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Name</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Subscriptions</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {channels && channels.length > 0 ? (
                channels.map((channel: any) => (
                  <tr key={channel.channel_id} className="text-white/80">
                    <td className="px-6 py-4 font-mono text-xs">{channel.channel_id}</td>
                    <td className="px-6 py-4">{channel.name}</td>
                    <td className="px-6 py-4 text-white/60">{channel.subscriptionCount || 0}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => {
                          if (confirm(`Delete channel ${channel.channel_id}?`)) {
                            deleteMutation.mutate(channel.channel_id);
                          }
                        }}
                        className="text-rose-300 hover:text-rose-200"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-6 text-center text-white/60">
                    No channels found.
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

