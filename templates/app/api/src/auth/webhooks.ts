import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { ReplayGuard } from './assertion.js';

// Signed webhooks (app -> other service, or REIKA -> app). Headers:
//   X-Reika-Timestamp  unix seconds
//   X-Reika-Nonce      random hex, single use inside the window
//   X-Reika-Signature  hex HMAC-SHA256 over `${ts}.${nonce}.${sha256hex(body)}`
// The receiver builds its guard as new ReplayGuard(WEBHOOK_WINDOW_S * 1000).

export const WEBHOOK_WINDOW_S = 300;

const TS_RE = /^\d{1,12}$/;
const NONCE_RE = /^[0-9a-f]{16,64}$/;
const SIG_RE = /^[0-9a-f]{64}$/;

const bodyHash = (body: string | Buffer): string => createHash('sha256').update(body).digest('hex');

export function webhookSignature(secret: string, ts: string, nonce: string, body: string | Buffer): string {
  return createHmac('sha256', secret).update(`${ts}.${nonce}.${bodyHash(body)}`, 'utf8').digest('hex');
}

export function signWebhook(
  body: string | Buffer,
  secret: string,
  options: { nowS?: number; nonce?: string } = {},
): Record<string, string> {
  const ts = String(options.nowS ?? Math.floor(Date.now() / 1000));
  const nonce = options.nonce ?? randomBytes(16).toString('hex');
  return {
    'X-Reika-Timestamp': ts,
    'X-Reika-Nonce': nonce,
    'X-Reika-Signature': webhookSignature(secret, ts, nonce, body),
  };
}

export type WebhookResult = { ok: true } | { ok: false; reason: 'malformed' | 'stale' | 'bad_signature' | 'replay' };

export interface VerifyWebhookInput {
  /** Header map; names are matched case-insensitively. */
  headers: Record<string, string | string[] | undefined>;
  body: string | Buffer;
  secret: string;
  nonces: ReplayGuard;
  nowS?: number;
}

export function verifyWebhook(input: VerifyWebhookInput): WebhookResult {
  const lower = new Map<string, string>();
  for (const [name, value] of Object.entries(input.headers)) {
    if (typeof value === 'string') lower.set(name.toLowerCase(), value);
  }
  const ts = lower.get('x-reika-timestamp') ?? '';
  const nonce = lower.get('x-reika-nonce') ?? '';
  const sig = lower.get('x-reika-signature') ?? '';
  if (!TS_RE.test(ts) || !NONCE_RE.test(nonce) || !SIG_RE.test(sig)) return { ok: false, reason: 'malformed' };

  const nowS = input.nowS ?? Math.floor(Date.now() / 1000);
  if (Math.abs(nowS - Number(ts)) > WEBHOOK_WINDOW_S) return { ok: false, reason: 'stale' };

  const expected = Buffer.from(webhookSignature(input.secret, ts, nonce, input.body), 'hex');
  if (!timingSafeEqual(expected, Buffer.from(sig, 'hex'))) return { ok: false, reason: 'bad_signature' };

  // Only a correctly signed request may use up a nonce.
  if (input.nonces.check(nonce, nowS * 1000)) return { ok: false, reason: 'replay' };
  return { ok: true };
}
