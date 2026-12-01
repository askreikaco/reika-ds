import Fastify, { type FastifyInstance } from 'fastify';
import swagger from '@fastify/swagger';
import { createRemoteJWKSet } from 'jose';
import type { Config } from './config.js';
import { ReplayGuard, REPLAY_TTL_MS, type VerifyKeys } from './auth/assertion.js';
import { jsonlAudit, type AuditLog } from './audit.js';
import { createItemStore, itemRoutes, type ItemStore } from './routes/items.js';

export interface BuildOptions {
  config: Config;
  /** Public key(s) for actor assertions. Default: a JWKS resolver from config.jwksUrl (none = assertions off). */
  assertionKeys?: VerifyKeys | null;
  store?: ItemStore;
  audit?: AuditLog;
  logger?: boolean;
}

export async function buildApp(options: BuildOptions): Promise<FastifyInstance> {
  const { config } = options;
  const keys =
    options.assertionKeys !== undefined
      ? options.assertionKeys
      : config.jwksUrl
        ? createRemoteJWKSet(new URL(config.jwksUrl))
        : null;

  const app = Fastify({ logger: options.logger ?? false });

  // Registered before the routes so every /v1 route is collected into the document.
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: { title: `${config.block} API`, version: config.version },
      components: {
        securitySchemes: {
          machineToken: { type: 'http', scheme: 'bearer' },
          actorAssertion: { type: 'apiKey', in: 'header', name: 'X-Reika-Actor-Assertion' },
        },
      },
    },
  });

  app.get('/healthz', { schema: { hide: true } }, async () => ({ ok: true, version: config.version }));
  app.get('/v1/openapi.json', { schema: { hide: true } }, async () => app.swagger());

  await itemRoutes(app, {
    block: config.block,
    appToken: config.appToken,
    keys,
    replay: new ReplayGuard(REPLAY_TTL_MS),
    store: options.store ?? createItemStore(),
    audit: options.audit ?? jsonlAudit(config.auditPath),
  });

  return app;
}
