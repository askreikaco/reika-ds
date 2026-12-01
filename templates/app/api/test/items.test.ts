import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { TEST_MACHINE_TOKEN, testConfig } from './helpers.js';

const auth = { authorization: `Bearer ${TEST_MACHINE_TOKEN}` };
let app: FastifyInstance;
let auditPath: string;

beforeEach(async () => {
  const config = testConfig();
  auditPath = config.auditPath;
  app = await buildApp({ config, assertionKeys: null });
  await app.ready();
});

describe('POST /v1/items', () => {
  it('preview writes nothing and adds no audit row', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/items?preview=1',
      headers: auth,
      payload: { name: 'draft' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ preview: true, wouldCreate: { name: 'draft' } });

    const list = await app.inject({ method: 'GET', url: '/v1/items', headers: auth });
    expect(list.json()).toEqual({ items: [] });
    expect(existsSync(auditPath)).toBe(false);
  });

  it('apply creates the item and writes one audit row', async () => {
    const res = await app.inject({ method: 'POST', url: '/v1/items', headers: auth, payload: { name: 'real' } });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.preview).toBe(false);
    expect(body.item).toMatchObject({ name: 'real' });

    const list = await app.inject({ method: 'GET', url: '/v1/items', headers: auth });
    expect(list.json().items).toHaveLength(1);

    const rows = readFileSync(auditPath, 'utf8').trim().split('\n');
    expect(rows).toHaveLength(1);
    expect(JSON.parse(rows[0])).toMatchObject({
      actor: 'machine',
      via: 'machine',
      operationId: 'app.createItem',
      action: 'items.create',
      id: body.item.id,
    });
  });

  it('rejects an empty name with 400', async () => {
    const res = await app.inject({ method: 'POST', url: '/v1/items', headers: auth, payload: { name: '' } });
    expect(res.statusCode).toBe(400);
  });
});
