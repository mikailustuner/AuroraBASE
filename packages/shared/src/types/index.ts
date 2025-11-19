export interface Project {
  id: string;
  name: string;
  slug: string;
  description?: string;
  status: 'provisioning' | 'ready' | 'error' | 'deleting';
  jwtSecret: string;
  config?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface DatabaseInstance {
  id?: string;
  name: string;
  host: string;
  port: number;
  user: string;
  password: string;
  projectId?: string;
}

export interface ServiceHealth {
  status: 'healthy' | 'unhealthy' | 'degraded';
  service: string;
  timestamp: Date;
  details?: Record<string, any>;
}

export interface ServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
  };
}

