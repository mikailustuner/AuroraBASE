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
  port: parseInt(process.env.PORT ?? '4605', 10),
  databaseUrl: sanitizeDatabaseUrl(process.env.DATABASE_URL ?? 'postgresql://localhost:5432/aurora-core'),
});

