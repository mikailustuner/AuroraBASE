import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../api/client';
import { useProjects } from '../api/projects';

interface FileItem {
  name: string;
  size: number;
  lastModified: Date;
  etag: string;
}

export const StoragePage = () => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const queryClient = useQueryClient();
  const { data: projects } = useProjects();

  useEffect(() => {
    if (projects && projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  const { data: filesData, isLoading: filesLoading } = useQuery<{ bucket: string; files: FileItem[] }>({
    queryKey: ['storage-files', selectedProjectId],
    queryFn: async () => {
      const response = await api.get(`/storage/projects/${selectedProjectId}/files`);
      return response.data;
    },
    enabled: !!selectedProjectId,
  });

  const files = filesData?.files || [];
  const bucket = filesData?.bucket || '';

  const uploadMutation = useMutation({
    mutationFn: async ({ projectId, file, fileName }: { projectId: string; file: File; fileName?: string }) => {
      const formData = new FormData();
      formData.append('file', file);
      if (fileName) {
        formData.append('fileName', fileName);
      }
      await api.post(`/storage/projects/${projectId}/files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storage-files', selectedProjectId] });
      toast.success('File uploaded successfully');
      setUploadFile(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to upload file');
    },
  });

  const deleteFileMutation = useMutation({
    mutationFn: async ({ projectId, fileName }: { projectId: string; fileName: string }) => {
      await api.delete(`/storage/projects/${projectId}/files/${fileName}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storage-files', selectedProjectId] });
      toast.success('File deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete file');
    },
  });

  const { data: stats } = useQuery<{ bucket: string; totalSize: number; fileCount: number }>({
    queryKey: ['storage-stats', selectedProjectId],
    queryFn: async () => {
      const response = await api.get(`/storage/projects/${selectedProjectId}/stats`);
      return response.data;
    },
    enabled: !!selectedProjectId,
  });

  const handleUpload = () => {
    if (!uploadFile || !selectedProjectId) return;
    uploadMutation.mutate({
      projectId: selectedProjectId,
      file: uploadFile,
    });
  };

  const handleDownload = (fileName: string) => {
    if (!selectedProjectId) return;
    window.open(`${import.meta.env.VITE_API_URL || 'https://api.udkdigital.cloud'}/storage/projects/${selectedProjectId}/files/${fileName}`, '_blank');
  };

  const handleDelete = (fileName: string) => {
    if (!selectedProjectId) return;
    if (confirm(`Are you sure you want to delete ${fileName}?`)) {
      deleteFileMutation.mutate({ projectId: selectedProjectId, fileName });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.35em] text-white/40">Storage</p>
        <h1 className="font-display text-3xl text-white">Buckets & Assets</h1>
        <p className="text-sm text-white/60">Securely manage edge storage pipelines.</p>
      </div>

      {projects && projects.length > 0 && (
        <div className="glass-panel p-6">
          <label className="text-sm text-white/60">Select Project</label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white focus:border-plasma-500/50 focus:outline-none"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id} className="bg-slate-900 text-white">
                {project.name} ({project.slug})
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedProjectId && (
        <>
          {stats && (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="glow-card">
                <p className="text-xs uppercase tracking-[0.3em] text-white/50">Bucket</p>
                <p className="mt-3 text-2xl font-semibold text-white">{stats.bucket}</p>
              </div>
              <div className="glow-card">
                <p className="text-xs uppercase tracking-[0.3em] text-white/50">Total Size</p>
                <p className="mt-3 text-2xl font-semibold text-white">{(stats.totalSize / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <div className="glow-card">
                <p className="text-xs uppercase tracking-[0.3em] text-white/50">File Count</p>
                <p className="mt-3 text-2xl font-semibold text-white">{stats.fileCount}</p>
              </div>
            </div>
          )}

          <div className="glass-panel p-6">
            <h2 className="text-xl font-semibold text-white">Upload File</h2>
            <p className="text-sm text-white/60">Drag and drop or select from your device.</p>
            <div className="mt-4 flex flex-col gap-4 md:flex-row">
              <input
                type="file"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="flex-1 rounded-2xl border border-dashed border-white/20 bg-black/20 px-4 py-3 text-sm text-white focus:border-plasma-500/50"
              />
              <button
                onClick={handleUpload}
                disabled={!uploadFile || uploadMutation.isPending}
                className="neon-button disabled:opacity-60"
              >
                {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
              </button>
            </div>
          </div>

          <div className="glass-panel p-0 overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
              <h2 className="text-xl font-semibold text-white">Files</h2>
              <span className="text-xs text-white/60">{files.length} items</span>
            </div>
            {filesLoading ? (
              <div className="px-6 py-6 text-white/60">Loading files…</div>
            ) : files.length === 0 ? (
              <div className="px-6 py-6 text-white/60">No files found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-white/50">
                    <tr>
                      <th className="px-6 py-3 text-left font-medium">Name</th>
                      <th className="px-6 py-3 text-left font-medium">Size</th>
                      <th className="px-6 py-3 text-left font-medium">Last Modified</th>
                      <th className="px-6 py-3 text-left font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {files.map((file) => (
                      <tr key={file.name} className="text-white/80">
                        <td className="px-6 py-3">{file.name}</td>
                        <td className="px-6 py-3">{(file.size / 1024).toFixed(2)} KB</td>
                        <td className="px-6 py-3">{new Date(file.lastModified).toLocaleString()}</td>
                        <td className="px-6 py-3">
                          <div className="flex gap-3 text-sm">
                            <button onClick={() => handleDownload(file.name)} className="text-plasma-300 hover:text-white">
                              Download
                            </button>
                            <button onClick={() => handleDelete(file.name)} className="text-rose-300 hover:text-rose-200">
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {!selectedProjectId && projects && projects.length === 0 && (
        <div className="glass-panel p-6 text-white/60">No projects found. Create a project first.</div>
      )}
    </div>
  );
};
