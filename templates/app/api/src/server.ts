import { buildApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig(process.env);
const app = await buildApp({ config, logger: true });
await app.listen({ port: config.port, host: config.host });
