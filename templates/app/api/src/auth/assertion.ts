import type { KeyObject } from 'node:crypto';
import { errors, jwtVerify, type JWTVerifyGetKey } from 'jose';

/** A static public key (CryptoKey or KeyObject) or a JWKS resolver (createRemoteJWKSet). */
export type VerifyKeys = CryptoKey | KeyObject | JWTVerifyGetKey;

// Actor assertion: the MCP signer sends `X-Reika-Actor-Assertion: <EdDSA JWS>` with claims
//   sub (actor), aud (= BLOCK), op (= operationId), iat, exp (exp - iat <= 60), jti (single use), elev (bool).

export const ASSERTION_MAX_LIFETIME_S = 60;
export const REPLAY_TTL_MS = 120_000;

/** Remembers keys for ttlMs. Entries expire in insertion order (constant TTL), and the oldest are evicted past max. */
export class ReplayGuard {
  private readonly seen = new Map<string, number>();

  constructor(
    private readonly ttlMs: number,
    private readonly max = 10_000,
  ) {}

  /** Returns true when `key` was already seen inside the TTL; otherwise records it and returns false. */
  check(key: string, nowMs: number): boolean {
    for (const [known, until] of this.seen) {
      if (until > nowMs) break;
      this.seen.delete(known);
    }
    if (this.seen.has(key)) return true;
    this.seen.set(key, nowMs + this.ttlMs);
    while (this.seen.size > this.max) {
      const oldest = this.seen.keys().next().value;
      if (oldest === undefined) break;
      this.seen.delete(oldest);
    }
    return false;
  }
}

export type AssertionReason = 'invalid' | 'audience' | 'operation' | 'lifetime' | 'replay';

export type AssertionResult = { ok: true; actor: string; elev: boolean } | { ok: false; reason: AssertionReason };

export interface AssertionCheck {
  token: string;
  block: string;
  operationId: string;
  keys: VerifyKeys;
  replay: ReplayGuard;
  nowMs?: () => number;
}

export async function verifyAssertion(check: AssertionCheck): Promise<AssertionResult> {
  const nowMs = check.nowMs ?? Date.now;
  let claims: Record<string, unknown>;
  try {
    const verified = await jwtVerify(check.token, check.keys, {
      algorithms: ['EdDSA'],
      audience: check.block,
      currentDate: new Date(nowMs()),
    });
    claims = verified.payload as Record<string, unknown>;
  } catch (err) {
    if (err instanceof errors.JWTClaimValidationFailed && err.claim === 'aud') {
      return { ok: false, reason: 'audience' };
    }
    return { ok: false, reason: 'invalid' };
  }

  const { sub, op, jti, iat, exp } = claims;
  if (typeof sub !== 'string' || sub.length === 0) return { ok: false, reason: 'invalid' };
  if (typeof jti !== 'string' || jti.length === 0) return { ok: false, reason: 'invalid' };
  if (typeof iat !== 'number' || typeof exp !== 'number') return { ok: false, reason: 'invalid' };
  if (exp - iat > ASSERTION_MAX_LIFETIME_S) return { ok: false, reason: 'lifetime' };
  if (op !== check.operationId) return { ok: false, reason: 'operation' };
  if (check.replay.check(jti, nowMs())) return { ok: false, reason: 'replay' };
  return { ok: true, actor: sub, elev: claims.elev === true };
}
