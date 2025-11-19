import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectAuthApi } from '../api/project-auth';

export const AuthUsersPage = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });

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

  const { data: users, isLoading } = useQuery({
    queryKey: ['project-auth-users', projectId],
    queryFn: async () => {
      const response = await projectAuthApi.listUsers(projectId);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: { email: string; password?: string }) => projectAuthApi.createUser(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-auth-users', projectId] });
      toast.success('User created successfully');
      setShowCreateForm(false);
      setFormData({ email: '', password: '' });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create user');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: string) => projectAuthApi.deleteUser(projectId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-auth-users', projectId] });
      toast.success('User deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete user');
    },
  });

  const handleCreate = () => {
    if (!formData.email) {
      toast.error('Email is required');
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Auth</p>
          <h1 className="font-display text-3xl text-white">Users</h1>
          <p className="text-sm text-white/60">Manage password, magic-link, and passwordless identities.</p>
        </div>
        <button onClick={() => setShowCreateForm(!showCreateForm)} className="neon-button w-full max-w-xs md:w-auto">
          {showCreateForm ? 'Close form' : 'Create user'}
        </button>
      </div>

      {showCreateForm && (
        <div className="glass-panel p-6 space-y-4">
          <h2 className="text-xl font-semibold text-white">Create credential</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-1">
              <label className="text-sm text-white/60">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
                placeholder="user@example.com"
              />
            </div>
            <div className="space-y-2 md:col-span-1">
              <label className="text-sm text-white/60">Password (optional)</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input-field"
                placeholder="Leave empty for passwordless"
              />
            </div>
          </div>
          <button onClick={handleCreate} disabled={createMutation.isPending} className="neon-button disabled:opacity-60">
            {createMutation.isPending ? 'Creating…' : 'Save user'}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="glass-panel p-6 text-white/60">Loading users…</div>
      ) : (
        <div className="glass-panel p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-white/50">
              <tr>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Email</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Created</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users && users.length > 0 ? (
                users.map((user: any) => (
                  <tr key={user.id} className="text-white/80">
                    <td className="px-6 py-4">{user.email}</td>
                    <td className="px-6 py-4">{new Date(user.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => {
                          if (confirm(`Delete user ${user.email}?`)) {
                            deleteMutation.mutate(user.id);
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
                  <td colSpan={3} className="px-6 py-6 text-center text-white/60">
                    No users yet. Create your first identity above.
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

