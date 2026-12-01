import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateKeyPair, SignJWT } from 'jose';
import type { Config } from '../src/config.js';

// Test fixtures only. None of these values is a real credential.
export const BLOCK = 'app';
export const TEST_MACHINE_TOKEN = 'test-only-machine-token';

export function testConfig(auditPath?: string): Config {
  return {
    block: BLOCK,
    version: 'test-sha',
    appToken: TEST_MACHINE_TOKEN,
    jwksUrl: null,
    auditPath: auditPath ?? join(mkdtempSync(join(tmpdir(), 'app-test-')), 'audit.jsonl'),
    port: 0,
    host: '127.0.0.1',
  };
}

export async function testKeys(): Promise<{ publicKey: CryptoKey; privateKey: CryptoKey }> {
  const pair = await generateKeyPair('EdDSA', { crv: 'Ed25519', extractable: true });
  return { publicKey: pair.publicKey, privateKey: pair.privateKey };
}

export interface AssertionOpts {
  sub?: string;
  op: string;
  aud?: string;
  elev?: boolean;
  jti?: string;
  lifetimeS?: number;
}

// Mints an EdDSA actor assertion the way the MCP signer does.
export async function mintAssertion(privateKey: CryptoKey, opts: AssertionOpts): Promise<string> {
  const iat = Math.floor(Date.now() / 1000);
  return new SignJWT({ op: opts.op, elev: opts.elev ?? false })
    .setProtectedHeader({ alg: 'EdDSA', typ: 'JWT' })
    .setSubject(opts.sub ?? 'owner@example.com')
    .setAudience(opts.aud ?? BLOCK)
    .setIssuedAt(iat)
    .setExpirationTime(iat + (opts.lifetimeS ?? 30))
    .setJti(opts.jti ?? randomUUID())
    .sign(privateKey);
}
