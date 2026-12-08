/**
 * server.js - START THE BACKEND
 *
 * Run with:  npm start   (inside /backend)
 * Reads backend/.env, opens the database, listens on PORT (default 3001).
 * If frontend/dist exists the same server also shows the website, so one address does everything.
 */
import { loadConfig } from './src/config.js';
import { createApp } from './src/app.js';

const config = loadConfig();
const app = createApp(config);
const port = await app.listen();
console.log(`IQC Portal API ready on http://localhost:${port}   (database: ${config.dbPath})`);

const stop = async () => { await app.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
