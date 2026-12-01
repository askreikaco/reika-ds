# MCP adapter (generic)

REIKA AI calls every app through one generic adapter. The app ships no MCP server code.

- Discovery: `GET /v1/openapi.json` lists every operation with its `operationId` (`<block>.<verb><Noun>`).
- Call: `app.call({ operationId, params, preview })`. The adapter maps `operationId` to its method and path from the spec, and sends `params` as path, query or JSON body.
- `preview: true` sends `?preview=1` on writes. Preview must write nothing; an apply writes and adds an audit row.
- Auth: machine calls send `Authorization: Bearer <APP_TOKEN>`. Per-person calls send `X-Reika-Actor-Assertion`, an EdDSA JWS signed by the MCP signer. The app checks `aud` (= BLOCK), `op` (= operationId), `exp - iat <= 60`, a single-use `jti`, and `elev=true` for non-GET calls.
- Keys: the signer publishes its public key at the URL in `MCP_JWKS_URL`. Private keys stay in the cred store.

Config example: `config.example.json` (names and URLs only, no secrets).
