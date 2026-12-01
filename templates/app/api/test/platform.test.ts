import { beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { BLOCK, testConfig } from './helpers.js';

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ config: testConfig(), assertionKeys: null });
  await app.ready();
});

describe('GET /healthz', () => {
  it('answers 200 without auth with the build SHA', async () => {
    const res = await app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true, version: 'test-sha' });
  });
});

describe('GET /v1/openapi.json', () => {
  it('is OpenAPI 3.1 and lists the items operations with block-prefixed operationIds', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/openapi.json' });
    expect(res.statusCode).toBe(200);
    const doc = res.json();
    expect(doc.openapi).toBe('3.1.0');
    expect(doc.paths['/v1/items'].get.operationId).toBe(`${BLOCK}.listItems`);
    expect(doc.paths['/v1/items'].post.operationId).toBe(`${BLOCK}.createItem`);
    expect(doc.components.securitySchemes.actorAssertion).toMatchObject({ in: 'header' });
  });

  it('does not list the unauthenticated health route', async () => {
    const doc = (await app.inject({ method: 'GET', url: '/v1/openapi.json' })).json();
    expect(doc.paths['/healthz']).toBeUndefined();
  });
});
