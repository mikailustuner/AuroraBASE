function sanitizeDatabaseUrl(url: string): string {
  if (!url) return url;
  
  const atIndex = url.lastIndexOf('@');
  if (atIndex === -1) {
    return url;
  }
  
  const beforeAt = url.substring(0, atIndex);
  const afterAt = url.substring(atIndex + 1);
  
  const userPassMatch = beforeAt.match(/^postgresql:\/\/([^:]+):(.+)$/);
  if (!userPassMatch) {
    return url;
  }
  
  const [, user, password] = userPassMatch;
  
  let encodedPassword: string;
  try {
    const decodedPassword = decodeURIComponent(password);
    encodedPassword = encodeURIComponent(decodedPassword);
  } catch {
    encodedPassword = encodeURIComponent(password);
  }
  
  return `postgresql://${user}:${encodedPassword}@${afterAt}`;
}

export default () => ({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT ?? '4601', 10),
  databaseUrl: sanitizeDatabaseUrl(process.env.DATABASE_URL ?? 'postgresql://localhost:5432/aurora-core'),
  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379/0',
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET ?? 'change-me-jwt-secret',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? 'change-me-refresh-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    postgresUser: process.env.POSTGRES_USER ?? 'aurora',
    postgresPassword: process.env.POSTGRES_PASSWORD ?? 'change_me_postgres',
  },
  controlPlane: {
    url: process.env.CONTROL_PLANE_URL ?? 'http://aurora-control-plane:4600',
  },
});

