# REIKA app template

A copyable starting point for a REIKA app: `/v1` OpenAPI API for people and AI, a generic MCP adapter, a React page on the reika-ds app shell, and deploy files for the droplet.

## Contents

```
api/       Fastify 5 + @fastify/swagger. /healthz, /v1/openapi.json, example /v1/items.
           auth/: machine token, actor assertion (EdDSA JWS), signed webhooks.
mcp/       How the generic adapter calls the app (no code), config example.
web/       React + Vite on @reika-ds/react AppShell and @reika-ds/data.
deploy/    docker-compose.yml, env.example (names only).
.github/   CI workflow for the REIKA CI hub (inactive inside reika-ds).
```

## Copy steps

1. Copy `templates/app` to a new repo (for example `askreikaco/<name>`), keeping the folder layout.
2. Rename the block: replace `app` (lowercase block name) in `api/src/config.ts` defaults, `web/src/App.tsx` (`appName`), `web/src/store.ts`, `web/vite.config.ts`, `deploy/docker-compose.yml` (`name:`, paths) and `deploy/env.example`. Set env `BLOCK` to the same value at run time.
3. Add the env names to the cred store (names only in the repo): `APP_TOKEN`, `MCP_JWKS_URL`, `BLOCK`, `AUDIT_LOG_PATH`. Values never go in git.
4. On the droplet: create `/opt/<block>/data` and `/opt/<block>/.env` from `deploy/env.example`, then `chmod 0600 /opt/<block>/.env`. Fill values from the cred store.
5. Replace the example resource (`api/src/routes/items.ts`) with yours. Keep the shape: list GET, create POST, `?preview=1` writes nothing, applied writes add one audit row.
6. Run `cd api && npm ci && npm test`, then `cd web && npm install && npm run build`.

## Rules

- UI: reika-ds components and tokens only. No raw colours, no new `!important`, no ID selectors. Screenshots go to the owner before a UI merge.
- API: `/v1` is the AI-first surface. Every operation has an `operationId` of `<block>.<verb><Noun>` and appears in `/v1/openapi.json`. The MCP adapter calls the app through that spec; do not hand-write per-app tools.
- Auth: a machine token (`APP_TOKEN`) or a verified actor assertion. Never a cookie for `/v1`. Non-GET calls need `elev=true`.
- Writes: preview first (`?preview=1`), then apply. Every applied write adds an audit row.
- Webhooks: sign with `X-Reika-Timestamp`, `X-Reika-Nonce`, `X-Reika-Signature`; reject a window over 300 s and a replayed nonce.
- CI: runs on `${{ vars.CI_RUNNER || 'reika-ci' }}` with a 30-minute timeout. Changes go by PR with green CI. Never push to main.
- No secrets in git, logs or PR text. Only env names.

## Local checks

```sh
cd api && npm ci && npm run lint && npm test && npm run build
```

The API tests cover: `/healthz`, the OpenAPI document, Bearer and assertion auth (bad audience, wrong operation, replayed `jti`, missing elevation), preview versus apply with audit, and webhook sign, verify, expiry and replay.
