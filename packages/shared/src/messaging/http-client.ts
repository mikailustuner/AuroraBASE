import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { ServiceResponse } from '../types';
import { Logger } from '../utils/logger';

export interface HttpClientConfig {
  baseURL: string;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  headers?: Record<string, string>;
}

export class HttpClient {
  private client: AxiosInstance;
  private logger: Logger;
  private retries: number;
  private retryDelay: number;

  constructor(config: HttpClientConfig) {
    this.logger = new Logger('HttpClient');
    this.retries = config.retries || 3;
    this.retryDelay = config.retryDelay || 1000;

    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        this.logger.debug(`Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        this.logger.error('Request error', error);
        return Promise.reject(error);
      },
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        this.logger.debug(`Response: ${response.status} ${response.config.url}`);
        return response;
      },
      async (error: AxiosError) => {
        const config = error.config as AxiosRequestConfig & { _retry?: boolean };
        
        // Retry logic
        if (this.shouldRetry(error) && config && !config._retry) {
          config._retry = true;
          
          for (let i = 0; i < this.retries; i++) {
            await this.delay(this.retryDelay * (i + 1));
            try {
              return await this.client.request(config);
            } catch (retryError) {
              if (i === this.retries - 1) {
                throw retryError;
              }
            }
          }
        }

        this.logger.error(`Response error: ${error.response?.status} ${error.config?.url}`, error.message);
        return Promise.reject(error);
      },
    );
  }

  private shouldRetry(error: AxiosError): boolean {
    if (!error.response) {
      return true; // Network error, retry
    }

    const status = error.response.status;
    return status >= 500 || status === 429; // Server errors or rate limit
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<ServiceResponse<T>> {
    try {
      const response = await this.client.get<ServiceResponse<T>>(url, config);
      return response.data;
    } catch (error) {
      return this.handleError(error);
    }
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ServiceResponse<T>> {
    try {
      const response = await this.client.post<ServiceResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      return this.handleError(error);
    }
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ServiceResponse<T>> {
    try {
      const response = await this.client.put<ServiceResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      return this.handleError(error);
    }
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ServiceResponse<T>> {
    try {
      const response = await this.client.patch<ServiceResponse<T>>(url, data, config);
      return response.data;
    } catch (error) {
      return this.handleError(error);
    }
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<ServiceResponse<T>> {
    try {
      const response = await this.client.delete<ServiceResponse<T>>(url, config);
      return response.data;
    } catch (error) {
      return this.handleError(error);
    }
  }

  private handleError(error: any): ServiceResponse {
    if (axios.isAxiosError(error)) {
      return {
        success: false,
        error: {
          code: error.response?.status?.toString() || 'UNKNOWN',
          message: error.response?.data?.message || error.message,
          details: error.response?.data,
        },
      };
    }

    return {
      success: false,
      error: {
        code: 'UNKNOWN',
        message: error.message || 'Unknown error',
      },
    };
  }

  setAuthToken(token: string): void {
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  removeAuthToken(): void {
    delete this.client.defaults.headers.common['Authorization'];
  }
}

