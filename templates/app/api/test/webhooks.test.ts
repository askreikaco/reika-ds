import { describe, expect, it } from 'vitest';
import { ReplayGuard } from '../src/auth/assertion.js';
import { signWebhook, verifyWebhook, WEBHOOK_WINDOW_S } from '../src/auth/webhooks.js';

const SECRET = 'test-only-webhook-secret';
const BODY = JSON.stringify({ event: 'items.created', id: 'x1' });
const NOW_S = 1_800_000_000;

const fresh = () => new ReplayGuard(WEBHOOK_WINDOW_S * 1000);

describe('signed webhooks', () => {
  it('signs and verifies a fresh request', () => {
    const headers = signWebhook(BODY, SECRET, { nowS: NOW_S, nonce: 'a'.repeat(32) });
    expect(headers['X-Reika-Signature']).toMatch(/^[0-9a-f]{64}$/);
    const result = verifyWebhook({ headers, body: BODY, secret: SECRET, nonces: fresh(), nowS: NOW_S });
    expect(result).toEqual({ ok: true });
  });

  it('rejects a timestamp outside the 300 s window (expired)', () => {
    const headers = signWebhook(BODY, SECRET, { nowS: NOW_S - WEBHOOK_WINDOW_S - 1 });
    const result = verifyWebhook({ headers, body: BODY, secret: SECRET, nonces: fresh(), nowS: NOW_S });
    expect(result).toEqual({ ok: false, reason: 'stale' });
  });

  it('rejects a replayed nonce', () => {
    const nonces = fresh();
    const headers = signWebhook(BODY, SECRET, { nowS: NOW_S, nonce: 'b'.repeat(32) });
    expect(verifyWebhook({ headers, body: BODY, secret: SECRET, nonces, nowS: NOW_S })).toEqual({ ok: true });
    expect(verifyWebhook({ headers, body: BODY, secret: SECRET, nonces, nowS: NOW_S })).toEqual({
      ok: false,
      reason: 'replay',
    });
  });

  it('rejects a tampered body and a wrong secret', () => {
    const headers = signWebhook(BODY, SECRET, { nowS: NOW_S });
    const tampered = verifyWebhook({ headers, body: BODY.replace('x1', 'x2'), secret: SECRET, nonces: fresh(), nowS: NOW_S });
    expect(tampered).toEqual({ ok: false, reason: 'bad_signature' });
    const wrongKey = verifyWebhook({ headers, body: BODY, secret: 'other', nonces: fresh(), nowS: NOW_S });
    expect(wrongKey).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('rejects missing or malformed headers', () => {
    const result = verifyWebhook({ headers: {}, body: BODY, secret: SECRET, nonces: fresh(), nowS: NOW_S });
    expect(result).toEqual({ ok: false, reason: 'malformed' });
  });
});
