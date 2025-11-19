export default () => ({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT ?? '4604', 10),
  controlPlane: {
    url: process.env.CONTROL_PLANE_URL ?? 'http://aurora-control-plane:4600',
  },
});

