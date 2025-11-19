import { makeExecutableSchema } from '@graphql-tools/schema';
import gql from 'graphql-tag';
import { GraphQLContext } from './context';

const typeDefs = gql`
  type Query {
    health: String!
    resources: [Resource!]!
    resource(id: ID!): Resource
  }

  type Mutation {
    createResource(input: CreateResourceInput!): Resource!
  }

  type Subscription {
    resourceCreated: Resource!
  }

  type Resource {
    id: ID!
    name: String!
    email: String
    createdAt: String!
  }

  input CreateResourceInput {
    name: String!
    email: String
  }
`;

const resolvers = {
  Query: {
    health: () => 'ok',
    resources: async (_: any, __: any, ctx: GraphQLContext) => {
      return ctx.prisma.$queryRaw`SELECT * FROM resources LIMIT 100`;
    },
    resource: async (_: any, { id }: { id: string }, ctx: GraphQLContext) => {
      const results = await ctx.prisma.$queryRawUnsafe(
        `SELECT * FROM resources WHERE id = $1`,
        id,
      );
      return Array.isArray(results) ? results[0] : null;
    },
  },
  Mutation: {
    createResource: async (_: any, { input }: any, ctx: GraphQLContext) => {
      const result = await ctx.prisma.$executeRawUnsafe(
        `INSERT INTO resources (name, email) VALUES ($1, $2) RETURNING *`,
        input.name,
        input.email || null,
      );
      return result;
    },
  },
  Subscription: {
    resourceCreated: {
      subscribe: () => {
        return {
          async *[Symbol.asyncIterator]() {
            yield { resourceCreated: { id: '1', name: 'test', createdAt: new Date().toISOString() } };
          },
        };
      },
    },
  },
};

export const buildSchema = () => makeExecutableSchema({ typeDefs, resolvers });

