export default () => ({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT ?? '4603', 10),
  minio: {
    endpoint: process.env.MINIO_ENDPOINT ?? 'minio',
    port: parseInt(process.env.MINIO_PORT ?? '9000', 10),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY ?? 'aurora',
    secretKey: process.env.MINIO_SECRET_KEY ?? 'aurora-secret',
  },
  controlPlane: {
    url: process.env.CONTROL_PLANE_URL ?? 'http://aurora-control-plane:4600',
  },
});

