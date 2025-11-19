import './instrumentation';
import Fastify from 'fastify';
import { ApolloServer } from '@apollo/server';
import { fastifyApolloDrainPlugin, fastifyApolloHandler } from '@as-integrations/fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { PrismaClient } from '@prisma/client';
import { buildSchema } from './schema';
import { createContext } from './context';
import DataLoader from 'dataloader';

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

const schema = buildSchema();
const apollo = new ApolloServer({
  schema,
  plugins: [fastifyApolloDrainPlugin(fastify)],
});

await apollo.start();

fastify.get('/health', async () => {
  await prisma.$queryRaw`SELECT 1`;
  return { status: 'ok' };
});

await fastify.register(async (fastify) => {
  fastify.route({
    url: '/graphql',
    method: ['GET', 'POST', 'OPTIONS'],
    handler: fastifyApolloHandler(apollo, {
      context: async () => createContext(prisma),
    }),
  });
});

const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '4100', 10);
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`Ion GraphQL listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

process.on('SIGTERM', async () => {
  await apollo.stop();
  await prisma.$disconnect();
  await fastify.close();
});

