import './instrumentation';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'postgresql://localhost:5432/nova',
    },
  },
});

const fastify = Fastify({ logger: true });

await fastify.register(helmet);
await fastify.register(cors, { origin: true });
await fastify.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

const createSchema = z.object({
  name: z.string().min(1).max(255),
  email: z.string().email().optional(),
});

fastify.get('/health', async () => {
  await prisma.$queryRaw`SELECT 1`;
  return { status: 'ok' };
});

fastify.get('/api/resources', async (request, reply) => {
  const resources = await prisma.$queryRaw`SELECT * FROM information_schema.tables WHERE table_schema = 'public'`;
  return resources;
});

fastify.post('/api/resources/:table', async (request, reply) => {
  const { table } = request.params as { table: string };
  const body = createSchema.parse(request.body);
  const result = await prisma.$executeRawUnsafe(
    `INSERT INTO ${table} (name, email) VALUES ($1, $2) RETURNING *`,
    body.name,
    body.email || null,
  );
  return result;
});

fastify.get('/api/resources/:table', async (request, reply) => {
  const { table } = request.params as { table: string };
  const result = await prisma.$queryRawUnsafe(`SELECT * FROM ${table} LIMIT 100`);
  return result;
});

fastify.get('/api/resources/:table/:id', async (request, reply) => {
  const { table, id } = request.params as { table: string; id: string };
  const result = await prisma.$queryRawUnsafe(`SELECT * FROM ${table} WHERE id = $1`, id);
  return result;
});

const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '4000', 10);
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`Nova API listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  await fastify.close();
});

