import type { FastifyReply, FastifyRequest } from 'fastify';
import { bearerToken, tokenMatches } from './token.js';
import { ReplayGuard, verifyAssertion, type VerifyKeys } from './assertion.js';

export interface Principal {
  /** 'machine' for APP_TOKEN callers; 'assertion' for a verified MCP actor. */
  via: 'machine' | 'assertion';
  /** Actor email for assertions, 'machine' for tokens. Written to the audit log. */
  id: string;
  elev: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    principal?: Principal;
  }
}

export interface GuardDeps {
  block: string;
  appToken: string | null;
  keys: VerifyKeys | null;
  replay: ReplayGuard;
}

// preHandler: one caller per request, machine token or verified actor assertion. Never a cookie.
// Non-GET calls need an assertion with elev=true (machine tokens are trusted as owner tooling).
export function requireCaller(deps: GuardDeps, operationId: string) {
  return async function guard(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const bearer = bearerToken(request.headers.authorization);
    if (bearer !== null) {
      if (!tokenMatches(bearer, deps.appToken)) {
        return void reply.code(401).send({ error: 'unauthorized' });
      }
      request.principal = { via: 'machine', id: 'machine', elev: true };
      return;
    }

    const assertion = request.headers['x-reika-actor-assertion'];
    if (typeof assertion !== 'string' || deps.keys === null) {
      return void reply.code(401).send({ error: 'unauthorized' });
    }
    const result = await verifyAssertion({
      token: assertion,
      block: deps.block,
      operationId,
      keys: deps.keys,
      replay: deps.replay,
    });
    if (!result.ok) {
      const status = result.reason === 'audience' || result.reason === 'operation' ? 403 : 401;
      return void reply.code(status).send({ error: result.reason });
    }
    if (request.method !== 'GET' && !result.elev) {
      return void reply.code(403).send({ error: 'elevation_required' });
    }
    request.principal = { via: 'assertion', id: result.actor, elev: result.elev };
  };
}
