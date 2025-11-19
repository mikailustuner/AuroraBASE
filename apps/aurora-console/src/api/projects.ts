import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import { useAuth } from '../contexts/AuthContext';

export interface ProjectDto {
  id: string;
  name: string;
  slug: string;
  status: string;
  createdAt: string;
}

export const useProjects = () => {
  const { isAuthenticated } = useAuth();
  
  return useQuery<ProjectDto[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data } = await api.get('/projects');
      return data;
    },
    retry: (failureCount, error: any) => {
      // 401 veya 429 hatası için retry yapma
      if (error?.response?.status === 401 || error?.response?.status === 429) {
        return false;
      }
      // Diğer hatalar için maksimum 1 kez retry yap
      return failureCount < 1;
    },
    // Kullanıcı authenticated değilse query'yi çalıştırma
    enabled: isAuthenticated,
    staleTime: 60000, // 1 dakika boyunca fresh olarak kabul et (cache'i optimize et)
    gcTime: 300000, // 5 dakika boyunca cache'de tut (eski adı: cacheTime)
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; slug: string; description?: string }) => api.post('/projects', payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
};

export const useProjectConfig = (id: string) =>
  useQuery({
    queryKey: ['project-config', id],
    queryFn: async () => {
      const { data } = await api.get(`/projects/${id}/config`);
      return data;
    },
    enabled: Boolean(id),
  });