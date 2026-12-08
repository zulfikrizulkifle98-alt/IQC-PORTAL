/**
 * vite.config.js - BUILD SETTINGS
 *
 * Tells Vite to use React and to build with relative paths so the files work from any folder.
 * Also forwards /api to the backend while developing, so the browser sees one address.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' + HashRouter keep the pages working when the built files are opened from any folder
// In development, /api requests are forwarded to the backend (npm run dev in /backend, port 3001)
const api = { '/api': 'http://localhost:3001' };
export default defineConfig({ plugins: [react()], base: './', server: { proxy: api }, preview: { proxy: api } });
