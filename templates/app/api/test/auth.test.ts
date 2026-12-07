import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { BLOCK, mintAssertion, TEST_MACHINE_TOKEN, testConfig, testKeys } from './helpers.js';

let app: FastifyInstance;
let privateKey: CryptoKey;
let auditPath: string;

beforeAll(async () => {
  const keys = await testKeys();
  privateKey = keys.privateKey;
  const config = testConfig();
  auditPath = config.auditPath;
  app = await buildApp({ config, assertionKeys: keys.publicKey });
  await app.ready();
});

const list = (headers: Record<string, string>) => app.inject({ method: 'GET', url: '/v1/items', headers });

describe('machine token (Bearer)', () => {
  it('accepts the APP_TOKEN', async () => {
    const res = await list({ authorization: `Bearer ${TEST_MACHINE_TOKEN}` });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ items: [] });
  });

  it('rejects a wrong token', async () => {
    const res = await list({ authorization: 'Bearer nope' });
    expect(res.statusCode).toBe(401);
  });

  it('rejects when no credential is presented', async () => {
    const res = await list({});
    expect(res.statusCode).toBe(401);
  });
});

describe('actor assertion (X-Reika-Actor-Assertion)', () => {
  it('happy path: right aud, right op, fresh jti', async () => {
    const token = await mintAssertion(privateKey, { op: `${BLOCK}.listItems` });
    const res = await list({ 'x-reika-actor-assertion': token });
    expect(res.statusCode).toBe(200);
  });

  it('rejects a bad audience with 403', async () => {
    const token = await mintAssertion(privateKey, { op: `${BLOCK}.listItems`, aud: 'other-block' });
    const res = await list({ 'x-reika-actor-assertion': token });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: 'audience' });
  });

  it('rejects a wrong operationId with 403', async () => {
    const token = await mintAssertion(privateKey, { op: `${BLOCK}.createItem` });
    const res = await list({ 'x-reika-actor-assertion': token });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: 'operation' });
  });

  it('rejects a replayed jti with 401', async () => {
    const jti = randomUUID();
    const first = await mintAssertion(privateKey, { op: `${BLOCK}.listItems`, jti });
    const second = await mintAssertion(privateKey, { op: `${BLOCK}.listItems`, jti });
    expect((await list({ 'x-reika-actor-assertion': first })).statusCode).toBe(200);
    const replayed = await list({ 'x-reika-actor-assertion': second });
    expect(replayed.statusCode).toBe(401);
    expect(replayed.json()).toEqual({ error: 'replay' });
  });

  it('rejects a lifetime over 60 s', async () => {
    const token = await mintAssertion(privateKey, { op: `${BLOCK}.listItems`, lifetimeS: 120 });
    const res = await list({ 'x-reika-actor-assertion': token });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({ error: 'lifetime' });
  });

  it('rejects a non-GET call without elev=true', async () => {
    const body = { name: 'no-elev' };
    const token = await mintAssertion(privateKey, { op: `${BLOCK}.createItem`, elev: false });
    const res = await app.inject({
      method: 'POST',
      url: '/v1/items',
      headers: { 'x-reika-actor-assertion': token },
      payload: body,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: 'elevation_required' });
  });

  it('accepts a non-GET call with elev=true and records the actor', async () => {
    const token = await mintAssertion(privateKey, { op: `${BLOCK}.createItem`, elev: true, sub: 'ana@example.com' });
    const res = await app.inject({
      method: 'POST',
      url: '/v1/items',
      headers: { 'x-reika-actor-assertion': token },
      payload: { name: 'with-elev' },
    });
    expect(res.statusCode).toBe(201);
    const row = readFileSync(auditPath, 'utf8').trim().split('\n').at(-1) ?? '';
    expect(JSON.parse(row)).toMatchObject({ actor: 'ana@example.com', via: 'assertion', action: 'items.create' });
  });
});
