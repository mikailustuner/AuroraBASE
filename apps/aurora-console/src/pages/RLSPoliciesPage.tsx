import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectAuthApi } from '../api/project-auth';

export const RLSPoliciesPage = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    policyId: '',
    tableName: '',
    operation: 'SELECT',
    definition: '',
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

  const { data: policies, isLoading } = useQuery({
    queryKey: ['project-rls-policies', projectId],
    queryFn: async () => {
      const response = await projectAuthApi.listPolicies(projectId);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: { policyId: string; tableName: string; operation: string; definition: string }) =>
      projectAuthApi.createPolicy(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-rls-policies', projectId] });
      toast.success('Policy created successfully');
      setShowCreateForm(false);
      setFormData({ policyId: '', tableName: '', operation: 'SELECT', definition: '' });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create policy');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ tableName, policyId }: { tableName: string; policyId: string }) =>
      projectAuthApi.deletePolicy(projectId, tableName, policyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-rls-policies', projectId] });
      toast.success('Policy deleted');
    },
  });

  const handleCreate = () => {
    if (!formData.policyId || !formData.tableName || !formData.definition) {
      toast.error('All fields are required');
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Security</p>
          <h1 className="font-display text-3xl text-white">RLS Policies</h1>
          <p className="text-sm text-white/60">Declarative access controls per table.</p>
        </div>
        <button onClick={() => setShowCreateForm(!showCreateForm)} className="neon-button w-full max-w-xs md:w-auto">
          {showCreateForm ? 'Close form' : 'Create policy'}
        </button>
      </div>

      {showCreateForm && (
        <div className="glass-panel p-6 space-y-4">
          <h2 className="text-xl font-semibold text-white">Define Policy</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm text-white/60">Policy ID</label>
              <input
                type="text"
                value={formData.policyId}
                onChange={(e) => setFormData({ ...formData, policyId: e.target.value })}
                className="input-field"
                placeholder="policy_name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-white/60">Table Name</label>
              <input
                type="text"
                value={formData.tableName}
                onChange={(e) => setFormData({ ...formData, tableName: e.target.value })}
                className="input-field"
                placeholder="profiles"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-white/60">Operation</label>
              <select
                value={formData.operation}
                onChange={(e) => setFormData({ ...formData, operation: e.target.value })}
                className="input-field"
              >
                <option value="SELECT">SELECT</option>
                <option value="INSERT">INSERT</option>
                <option value="UPDATE">UPDATE</option>
                <option value="DELETE">DELETE</option>
                <option value="ALL">ALL</option>
              </select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm text-white/60">Policy Definition (SQL)</label>
              <textarea
                value={formData.definition}
                onChange={(e) => setFormData({ ...formData, definition: e.target.value })}
                className="input-field font-mono text-sm"
                rows={4}
                placeholder="auth.uid() = user_id"
              />
            </div>
          </div>
          <button onClick={handleCreate} disabled={createMutation.isPending} className="neon-button disabled:opacity-60">
            {createMutation.isPending ? 'Creating…' : 'Create policy'}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="glass-panel p-6 text-white/60">Loading policies…</div>
      ) : (
        <div className="glass-panel p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-white/50">
              <tr>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Table</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Policy</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Operation</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Definition</th>
                <th className="px-6 py-3 text-left uppercase tracking-[0.3em] text-xs">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {policies && policies.length > 0 ? (
                policies.map((policy: any, idx: number) => (
                  <tr key={idx} className="text-white/80">
                    <td className="px-6 py-4">{policy.tablename}</td>
                    <td className="px-6 py-4">{policy.policy_id}</td>
                    <td className="px-6 py-4">{policy.operation}</td>
                    <td className="px-6 py-4 font-mono text-xs text-white/60">{policy.using_expression || '-'}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => {
                          if (confirm(`Delete policy ${policy.policy_id}?`)) {
                            deleteMutation.mutate({ tableName: policy.tablename, policyId: policy.policy_id });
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
                  <td colSpan={5} className="px-6 py-6 text-center text-white/60">
                    No policies defined yet.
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

