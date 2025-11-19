import { api } from './client';

export interface AuthUser {
  id: string;
  email: string;
  raw_user_meta_data?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface AuthProvider {
  id: string;
  provider_id: string;
  provider_type: string;
  enabled: boolean;
  config: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface RLSPolicy {
  schemaname: string;
  tablename: string;
  policy_id: string;
  operation: string;
  using_expression?: string;
  with_check_expression?: string;
}

export interface RealtimeChannel {
  id: string;
  channel_id: string;
  name: string;
  config?: Record<string, any>;
  subscriptionCount?: number;
  created_at: string;
  updated_at: string;
}

export interface EdgeFunction {
  id: string;
  name: string;
  code: string;
  version: number;
  status: string;
  deployedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const projectAuthApi = {
  // Auth Users
  listUsers: (projectId: string) => api.get<AuthUser[]>(`/projects/${projectId}/auth/users`),
  getUser: (projectId: string, userId: string) =>
    api.get<AuthUser>(`/projects/${projectId}/auth/users/${userId}`),
  createUser: (projectId: string, data: { email: string; password?: string; metadata?: Record<string, any> }) =>
    api.post<AuthUser>(`/projects/${projectId}/auth/users`, data),
  updateUser: (projectId: string, userId: string, data: { email?: string; password?: string; metadata?: Record<string, any> }) =>
    api.patch<AuthUser>(`/projects/${projectId}/auth/users/${userId}`, data),
  deleteUser: (projectId: string, userId: string) =>
    api.delete(`/projects/${projectId}/auth/users/${userId}`),

  // Auth Providers
  listProviders: (projectId: string) => api.get<AuthProvider[]>(`/projects/${projectId}/auth/providers`),
  getProvider: (projectId: string, providerId: string) =>
    api.get<AuthProvider>(`/projects/${projectId}/auth/providers/${providerId}`),
  createProvider: (projectId: string, data: { type: string; providerId: string; enabled?: boolean; config: Record<string, any> }) =>
    api.post<AuthProvider>(`/projects/${projectId}/auth/providers`, data),
  updateProvider: (projectId: string, providerId: string, data: { enabled?: boolean; config?: Record<string, any> }) =>
    api.patch<AuthProvider>(`/projects/${projectId}/auth/providers/${providerId}`, data),
  deleteProvider: (projectId: string, providerId: string) =>
    api.delete(`/projects/${projectId}/auth/providers/${providerId}`),

  // RLS Policies
  listPolicies: (projectId: string) => api.get<RLSPolicy[]>(`/projects/${projectId}/auth/policies`),
  getPolicy: (projectId: string, tableName: string, policyId: string) =>
    api.get<RLSPolicy>(`/projects/${projectId}/auth/policies/${tableName}/${policyId}`),
  createPolicy: (projectId: string, data: { policyId: string; tableName: string; operation: string; definition: string }) =>
    api.post<RLSPolicy>(`/projects/${projectId}/auth/policies`, data),
  updatePolicy: (projectId: string, tableName: string, policyId: string, data: { operation?: string; definition?: string }) =>
    api.patch<RLSPolicy>(`/projects/${projectId}/auth/policies/${tableName}/${policyId}`, data),
  deletePolicy: (projectId: string, tableName: string, policyId: string) =>
    api.delete(`/projects/${projectId}/auth/policies/${tableName}/${policyId}`),

  // Realtime Channels
  listChannels: (projectId: string) => api.get<RealtimeChannel[]>(`/projects/${projectId}/realtime/channels`),
  getChannel: (projectId: string, channelId: string) =>
    api.get<RealtimeChannel>(`/projects/${projectId}/realtime/channels/${channelId}`),
  createChannel: (projectId: string, data: { channelId: string; name: string; config?: Record<string, any> }) =>
    api.post<RealtimeChannel>(`/projects/${projectId}/realtime/channels`, data),
  deleteChannel: (projectId: string, channelId: string) =>
    api.delete(`/projects/${projectId}/realtime/channels/${channelId}`),
  getSubscriptions: (projectId: string, channelId: string) =>
    api.get(`/projects/${projectId}/realtime/channels/${channelId}/subscriptions`),

  // Edge Functions
  listFunctions: (projectId: string) => api.get<EdgeFunction[]>(`/projects/${projectId}/functions`),
  getFunction: (projectId: string, name: string) =>
    api.get<EdgeFunction>(`/projects/${projectId}/functions/${name}`),
  getFunctionVersions: (projectId: string, name: string) =>
    api.get<EdgeFunction[]>(`/projects/${projectId}/functions/${name}/versions`),
  createFunction: (projectId: string, data: { name: string; code: string }) =>
    api.post<EdgeFunction>(`/projects/${projectId}/functions`, data),
  updateFunction: (projectId: string, name: string, data: { code: string }) =>
    api.patch<EdgeFunction>(`/projects/${projectId}/functions/${name}`, data),
  deployFunction: (projectId: string, name: string) =>
    api.post<EdgeFunction>(`/projects/${projectId}/functions/${name}/deploy`),
  deleteFunction: (projectId: string, name: string) =>
    api.delete(`/projects/${projectId}/functions/${name}`),
};

