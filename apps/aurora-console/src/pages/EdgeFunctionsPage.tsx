import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectAuthApi } from '../api/project-auth';
import Editor from '@monaco-editor/react';
import toast from 'react-hot-toast';

export const EdgeFunctionsPage = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedFunction, setSelectedFunction] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', code: 'export default async function handler(req) {\n  return new Response("Hello World", { status: 200 });\n}' });

  if (!projectId) {
    return (
      <div className="text-slate-400">
        Please select a project first. <button onClick={() => navigate('/projects')} className="text-aurora-400 hover:underline">Go to Projects</button>
      </div>
    );
  }

  const { data: functions, isLoading } = useQuery({
    queryKey: ['project-edge-functions', projectId],
    queryFn: async () => {
      const response = await projectAuthApi.listFunctions(projectId);
      return response.data;
    },
  });

  const { data: functionDetail } = useQuery({
    queryKey: ['project-edge-function', projectId, selectedFunction],
    queryFn: async () => {
      if (!selectedFunction) return null;
      const response = await projectAuthApi.getFunction(projectId, selectedFunction);
      return response.data;
    },
    enabled: !!selectedFunction,
  });

  useEffect(() => {
    if (functionDetail) {
      setFormData((prev) => ({ ...prev, code: functionDetail.code }));
    }
  }, [functionDetail]);

  const createMutation = useMutation({
    mutationFn: (data: { name: string; code: string }) => projectAuthApi.createFunction(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-edge-functions', projectId] });
      toast.success('Function created successfully');
      setShowCreateForm(false);
      setFormData({ name: '', code: 'export default async function handler(req) {\n  return new Response("Hello World", { status: 200 });\n}' });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create function');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ name, code }: { name: string; code: string }) => projectAuthApi.updateFunction(projectId, name, { code }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-edge-functions', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-edge-function', projectId, selectedFunction] });
      toast.success('Function updated');
    },
  });

  const deployMutation = useMutation({
    mutationFn: (name: string) => projectAuthApi.deployFunction(projectId, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-edge-functions', projectId] });
      toast.success('Function deployed');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (name: string) => projectAuthApi.deleteFunction(projectId, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-edge-functions', projectId] });
      if (selectedFunction) setSelectedFunction(null);
      toast.success('Function deleted');
    },
  });

  const handleCreate = () => {
    if (!formData.name || !formData.code) {
      toast.error('Name and code are required');
      return;
    }
    createMutation.mutate(formData);
  };

  const handleUpdate = () => {
    if (!selectedFunction || !functionDetail) return;
    updateMutation.mutate({ name: selectedFunction, code: formData.code });
  };

  return (
    <div className="flex h-full flex-col space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Compute</p>
          <h1 className="font-display text-3xl text-white">Edge Functions</h1>
          <p className="text-sm text-white/60">Versioned serverless functions with instant deploys.</p>
        </div>
        <button
          onClick={() => {
            setShowCreateForm(!showCreateForm);
            setSelectedFunction(null);
          }}
          className="neon-button w-full max-w-xs md:w-auto"
        >
          {showCreateForm ? 'Close composer' : 'Create function'}
        </button>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Function List */}
        <div className="glass-panel flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-lg font-semibold text-white">Functions</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-slate-400">Loading...</div>
            ) : functions && functions.length > 0 ? (
              <div className="divide-y divide-slate-800">
                {functions.map((func: any) => (
                  <div
                    key={func.name}
                    onClick={() => {
                      setSelectedFunction(func.name);
                      setShowCreateForm(false);
                    }}
                    className={`cursor-pointer border-b border-white/5 p-4 transition ${
                      selectedFunction === func.name ? 'bg-white/5' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-white">{func.name}</div>
                        <div className="text-sm text-white/50">
                          v{func.version} • {func.status}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete function ${func.name}?`)) {
                            deleteMutation.mutate(func.name);
                          }
                        }}
                        className="text-sm text-rose-300 hover:text-rose-200"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-slate-400">No functions found</div>
            )}
          </div>
        </div>

        {/* Function Editor */}
        <div className="glass-panel flex flex-col overflow-hidden">
          {showCreateForm ? (
            <>
              <div className="border-b border-white/5 p-4">
                <h2 className="text-lg font-semibold text-white">Create Function</h2>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-4">
                <div>
                  <label className="mb-1 block text-sm text-white/60">Function Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                    placeholder="my-function"
                  />
                </div>
                <div className="flex flex-1 flex-col">
                  <label className="mb-1 block text-sm text-white/60">Code</label>
                  <div className="flex-1 overflow-hidden rounded-2xl border border-white/10">
                    <Editor
                      height="100%"
                      defaultLanguage="javascript"
                      value={formData.code}
                      onChange={(value) => setFormData({ ...formData, code: value || '' })}
                      theme="vs-dark"
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                      }}
                    />
                  </div>
                </div>
                <button onClick={handleCreate} disabled={createMutation.isPending} className="neon-button disabled:opacity-60">
                  {createMutation.isPending ? 'Creating…' : 'Create Function'}
                </button>
              </div>
            </>
          ) : selectedFunction && functionDetail ? (
            <>
              <div className="flex items-center justify-between border-b border-white/5 p-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">{functionDetail.name}</h2>
                  <div className="text-sm text-white/50">
                    v{functionDetail.version} • {functionDetail.status}
                  </div>
                </div>
                <button
                  onClick={() => deployMutation.mutate(selectedFunction)}
                  disabled={deployMutation.isPending}
                  className="rounded-2xl border border-emerald-400/40 px-4 py-2 text-sm text-emerald-200 transition hover:border-emerald-300/60"
                >
                  {deployMutation.isPending ? 'Deploying…' : 'Deploy'}
                </button>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex-1 overflow-hidden rounded-2xl border border-white/10">
                  <Editor
                    height="100%"
                    defaultLanguage="javascript"
                    value={formData.code || functionDetail.code}
                    onChange={(value) => setFormData({ ...formData, code: value || '' })}
                    theme="vs-dark"
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                    }}
                  />
                </div>
                <button onClick={handleUpdate} disabled={updateMutation.isPending} className="neon-button disabled:opacity-60">
                  {updateMutation.isPending ? 'Updating…' : 'Update Function'}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-white/60">
              Select a function to edit or create a new one
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

