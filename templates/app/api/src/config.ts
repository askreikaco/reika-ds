// Runtime config from environment variables. Values never live in the repo: set them in the cred store, then /opt/<block>/.env.
export interface Config {
  /** Block name (lowercase). Prefixes every operationId and is the assertion audience (env BLOCK). */
  block: string;
  /** Git SHA of the running build (env GIT_SHA), echoed by /healthz. */
  version: string;
  /** Machine token (env APP_TOKEN). Unset or empty = machine auth disabled. */
  appToken: string | null;
  /** JWKS URL of the MCP signer (env MCP_JWKS_URL). Unset = actor assertions disabled. */
  jwksUrl: string | null;
  /** JSONL audit file for applied writes (env AUDIT_LOG_PATH). */
  auditPath: string;
  port: number;
  host: string;
}

const BLOCK_RE = /^[a-z][a-z0-9-]{1,31}$/;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const block = env.BLOCK || 'app';
  if (!BLOCK_RE.test(block)) {
    throw new Error('BLOCK must be 2-32 chars: lowercase letters, digits, hyphen, starting with a letter');
  }
  return {
    block,
    version: env.GIT_SHA || 'dev',
    appToken: env.APP_TOKEN || null,
    jwksUrl: env.MCP_JWKS_URL || null,
    auditPath: env.AUDIT_LOG_PATH || './data/audit.jsonl',
    port: Number(env.PORT || 3000),
    host: env.HOST || '0.0.0.0',
  };
}
