/**
 * config.js - SETTINGS FROM THE .env FILE
 *
 * Reads backend/.env (if it exists) and turns the values into one config object.
 * Every setting has a safe default, so the server also starts without a .env file.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BACKEND_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(BACKEND_DIR, '.env')); } catch { /* no .env file: use defaults */ }

export function loadConfig(overrides = {}) {
  const e = process.env;
  return {
    port: Number(e.PORT || 3001),
    dbPath: e.DB_PATH ? path.resolve(BACKEND_DIR, e.DB_PATH) : path.join(BACKEND_DIR, 'data', 'iqc.sqlite'),
    secret: e.TOKEN_SECRET || '',
    tokenHours: Number(e.TOKEN_HOURS || 12),
    corsOrigin: e.CORS_ORIGIN || '',
    staticDir: e.STATIC_DIR ? path.resolve(BACKEND_DIR, e.STATIC_DIR) : path.resolve(BACKEND_DIR, '..', 'frontend', 'dist'),
    adminUser: e.ADMIN_USERNAME || 'admin',
    adminPassword: e.ADMIN_PASSWORD || '',
    quiet: false,
    ...overrides,
  };
}
