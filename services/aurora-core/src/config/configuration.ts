function sanitizeDatabaseUrl(url: string): string {
  if (!url) return url;
  
  // Always parse and URL encode the password to handle special characters
  // Format: postgresql://user:password@host:port/database
  // Note: Password may contain @, :, #, etc. which need to be URL encoded
  // We find the last @ before the host (password may contain @)
  const atIndex = url.lastIndexOf('@');
  if (atIndex === -1) {
    // No @ found, return as is
    return url;
  }
  
  const beforeAt = url.substring(0, atIndex); // postgresql://user:password
  const afterAt = url.substring(atIndex + 1); // host:port/database
  
  // Extract user and password from beforeAt
  const userPassMatch = beforeAt.match(/^postgresql:\/\/([^:]+):(.+)$/);
  if (!userPassMatch) {
    // No user:password format, return as is
    return url;
  }
  
  const [, user, password] = userPassMatch;
  
  // URL decode first in case it's already encoded, then encode again to ensure it's properly encoded
  let encodedPassword: string;
  try {
    const decodedPassword = decodeURIComponent(password);
    encodedPassword = encodeURIComponent(decodedPassword);
  } catch {
    // If decode fails, password might not be encoded, so just encode it
    encodedPassword = encodeURIComponent(password);
  }
  
  return `postgresql://${user}:${encodedPassword}@${afterAt}`;
}

export default () => ({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT ?? '4600', 10),
  databaseUrl: sanitizeDatabaseUrl(process.env.DATABASE_URL ?? 'postgresql://localhost:5432/aurora-core'),
  controlPlaneDomain: process.env.CONTROL_PLANE_DOMAIN ?? 'aurorastack.local',
  kubernetes: {
    kubeconfig: process.env.KUBECONFIG,
    namespacePrefix: process.env.NAMESPACE_PREFIX ?? 'aurora',
  },
  nats: {
    url: process.env.NATS_URL ?? 'nats://localhost:4222',
  },
  kafka: {
    brokers: (process.env.KAFKA_BROKERS ?? '').split(',').filter(Boolean),
  },
  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379/0',
  },
  vault: {
    address: process.env.VAULT_ADDR ?? 'http://127.0.0.1:8200',
    token: process.env.VAULT_TOKEN,
  },
  minio: {
    endpoint: process.env.MINIO_ENDPOINT ?? 'localhost',
    accessKey: process.env.MINIO_ACCESS_KEY ?? 'aurora',
    secretKey: process.env.MINIO_SECRET_KEY ?? 'aurora-secret',
    useSSL: process.env.MINIO_USE_SSL === 'true',
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET ?? 'change-me-jwt-secret',
  },
  services: {
    auth: {
      url: process.env.AUTH_SERVICE_URL ?? 'http://aurora-auth:4601',
    },
    database: {
      url: process.env.DATABASE_SERVICE_URL ?? 'http://aurora-database:4602',
    },
    storage: {
      url: process.env.STORAGE_SERVICE_URL ?? 'http://aurora-storage:4603',
    },
    realtime: {
      url: process.env.REALTIME_SERVICE_URL ?? 'http://aurora-realtime:4604',
    },
    functions: {
      url: process.env.FUNCTIONS_SERVICE_URL ?? 'http://aurora-functions:4605',
    },
  },
});