import { PrismaClient } from '@prisma/client';
import DataLoader from 'dataloader';

export interface GraphQLContext {
  prisma: PrismaClient;
  loaders: {
    resourceLoader: DataLoader<string, any>;
  };
}

export const createContext = (prisma: PrismaClient): GraphQLContext => {
  return {
    prisma,
    loaders: {
      resourceLoader: new DataLoader(async (ids: readonly string[]) => {
        const results = await prisma.$queryRawUnsafe(
          `SELECT * FROM resources WHERE id = ANY($1::text[])`,
          ids,
        );
        const map = new Map((results as any[]).map((r) => [r.id, r]));
        return ids.map((id) => map.get(id) || null);
      }),
    },
  };
};

