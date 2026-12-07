import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { requireCaller, type GuardDeps } from '../auth/guard.js';
import type { AuditLog } from '../audit.js';

// Example resource. Replace with your own: keep the shape (list GET, create POST, ?preview=1, audit on apply).

export interface Item {
  id: string;
  name: string;
  createdAt: string;
}

export interface ItemStore {
  list(): Item[];
  add(name: string): Item;
}

// In-memory store for the template. Swap for your database; keep the interface.
export function createItemStore(seed: Item[] = []): ItemStore {
  const items = [...seed];
  return {
    list: () => [...items],
    add(name) {
      const item: Item = { id: randomUUID(), name, createdAt: new Date().toISOString() };
      items.push(item);
      return item;
    },
  };
}

const itemSchema = {
  type: 'object',
  required: ['id', 'name', 'createdAt'],
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' },
  },
} as const;

const createResponse = {
  type: 'object',
  required: ['preview'],
  properties: {
    preview: { type: 'boolean' },
    wouldCreate: { type: 'object', properties: { name: { type: 'string' } } },
    item: itemSchema,
  },
} as const;

export interface ItemRouteDeps extends GuardDeps {
  store: ItemStore;
  audit: AuditLog;
}

export async function itemRoutes(app: FastifyInstance, deps: ItemRouteDeps): Promise<void> {
  const listId = `${deps.block}.listItems`;
  const createId = `${deps.block}.createItem`;

  app.get(
    '/v1/items',
    {
      schema: {
        tags: ['items'],
        operationId: listId,
        summary: 'List items',
        response: {
          200: {
            type: 'object',
            required: ['items'],
            properties: { items: { type: 'array', items: itemSchema } },
          },
        },
      },
      preHandler: requireCaller(deps, listId),
    },
    async () => ({ items: deps.store.list() }),
  );

  app.post<{ Querystring: { preview?: string }; Body: { name: string } }>(
    '/v1/items',
    {
      schema: {
        tags: ['items'],
        operationId: createId,
        summary: 'Create an item. With ?preview=1 nothing is written and no audit row is added.',
        querystring: {
          type: 'object',
          properties: { preview: { type: 'string', enum: ['0', '1'] } },
        },
        body: {
          type: 'object',
          required: ['name'],
          additionalProperties: false,
          properties: { name: { type: 'string', minLength: 1, maxLength: 200 } },
        },
        response: { 200: createResponse, 201: createResponse },
      },
      preHandler: requireCaller(deps, createId),
    },
    async (request, reply) => {
      const { name } = request.body;
      if (request.query.preview === '1') {
        return reply.code(200).send({ preview: true, wouldCreate: { name } });
      }
      const item = deps.store.add(name);
      const principal = request.principal;
      await deps.audit.append({
        ts: new Date().toISOString(),
        actor: principal?.id ?? 'unknown',
        via: principal?.via ?? 'machine',
        operationId: createId,
        action: 'items.create',
        id: item.id,
      });
      return reply.code(201).send({ preview: false, item });
    },
  );
}
