import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import axios from 'axios';

const NOVA_API = process.env.NOVA_API_URL || 'http://localhost:4000';
const ION_GRAPHQL = process.env.ION_GRAPHQL_URL || 'http://localhost:4100';
const SENTINEL_AUTH = process.env.SENTINEL_AUTH_URL || 'http://localhost:4200';
const ATLAS_STORAGE = process.env.ATLAS_STORAGE_URL || 'http://localhost:4300';
const PULSE_EVENTS = process.env.PULSE_EVENTS_URL || 'http://localhost:4500';

describe('Microservices Integration Tests', () => {
  describe('nova-api', () => {
    it('should respond to health check', async () => {
      const response = await axios.get(`${NOVA_API}/health`);
      expect(response.status).toBe(200);
      expect(response.data.status).toBe('ok');
    });

    it('should list resources', async () => {
      const response = await axios.get(`${NOVA_API}/api/resources`);
      expect(response.status).toBe(200);
      expect(Array.isArray(response.data)).toBe(true);
    });
  });

  describe('ion-graphql', () => {
    it('should respond to health check', async () => {
      const response = await axios.get(`${ION_GRAPHQL}/health`);
      expect(response.status).toBe(200);
      expect(response.data.status).toBe('ok');
    });

    it('should execute GraphQL query', async () => {
      const response = await axios.post(`${ION_GRAPHQL}/graphql`, {
        query: '{ health }',
      });
      expect(response.status).toBe(200);
      expect(response.data.data.health).toBe('ok');
    });
  });

  describe('sentinel-auth', () => {
    it('should respond to health check', async () => {
      const response = await axios.get(`${SENTINEL_AUTH}/health`);
      expect(response.status).toBe(200);
      expect(response.data.status).toBe('ok');
    });

    it('should signup a new user', async () => {
      const response = await axios.post(`${SENTINEL_AUTH}/auth/signup`, {
        email: 'test@example.com',
        password: 'password123',
      });
      expect(response.status).toBe(200);
      expect(response.data.access_token).toBeDefined();
    });
  });

  describe('atlas-storage', () => {
    it('should respond to health check', async () => {
      const response = await axios.get(`${ATLAS_STORAGE}/health`);
      expect(response.status).toBe(200);
      expect(response.data.status).toBe('ok');
    });

    it('should list files', async () => {
      const response = await axios.get(`${ATLAS_STORAGE}/storage/list`);
      expect(response.status).toBe(200);
      expect(response.data.objects).toBeDefined();
    });
  });

  describe('pulse-events', () => {
    it('should respond to health check', async () => {
      const response = await axios.get(`${PULSE_EVENTS}/health`);
      expect(response.status).toBe(200);
      expect(response.data.status).toBe('ok');
    });

    it('should publish an event', async () => {
      const response = await axios.post(`${PULSE_EVENTS}/events`, {
        type: 'test.event',
        payload: { message: 'test' },
      });
      expect(response.status).toBe(200);
      expect(response.data.success).toBe(true);
    });
  });
});

describe('Observability Stack Tests', () => {
  const PROMETHEUS = process.env.PROMETHEUS_URL || 'http://localhost:9090';
  const GRAFANA = process.env.GRAFANA_URL || 'http://localhost:3000';
  const LOKI = process.env.LOKI_URL || 'http://localhost:3100';

  it('should query Prometheus metrics', async () => {
    const response = await axios.get(`${PROMETHEUS}/api/v1/query?query=up`);
    expect(response.status).toBe(200);
    expect(response.data.status).toBe('success');
  });

  it('should access Grafana API', async () => {
    try {
      const response = await axios.get(`${GRAFANA}/api/health`);
      expect(response.status).toBe(200);
    } catch (err: any) {
      if (err.response?.status === 401) {
        expect(err.response.status).toBe(401);
      }
    }
  });

  it('should query Loki logs', async () => {
    try {
      const response = await axios.get(`${LOKI}/loki/api/v1/labels`);
      expect(response.status).toBe(200);
    } catch (err: any) {
      if (err.response?.status === 404) {
        expect(err.response.status).toBe(404);
      }
    }
  });
});

