/**
 * scripts/dev.mjs - RUN BACKEND AND FRONTEND TOGETHER IN ONE TERMINAL:   npm run dev
 * Starts the API (backend, port 3001, restarts when you change a file) and the Vite dev server (frontend, port 5173),
 * prefixes every line with [api] or [web], and stops both when you press Ctrl+C or when one of them exits.
 * No extra packages needed.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const win = process.platform === 'win32';
const jobs = [
  { tag: 'api', color: '\x1b[36m', dir: 'backend', cmd: 'npm run dev' },
  { tag: 'web', color: '\x1b[35m', dir: 'frontend', cmd: 'npm run dev' },
];
const kids = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return; stopping = true;
  for (const k of kids) {
    try { win ? spawn('taskkill', ['/pid', String(k.pid), '/T', '/F'], { stdio: 'ignore' }) : process.kill(-k.pid, 'SIGTERM'); } catch { /* already gone */ }
  }
  setTimeout(() => process.exit(code), 400);
}

for (const j of jobs) {
  const k = spawn(j.cmd, { cwd: path.join(root, j.dir), shell: true, detached: !win, env: { ...process.env, FORCE_COLOR: '1' } });
  kids.push(k);
  const pipe = (stream, out) => {
    let buf = '';
    stream.on('data', (d) => { buf += d; const lines = buf.split(/\r?\n/); buf = lines.pop(); for (const l of lines) if (l.trim()) out.write(`${j.color}[${j.tag}]\x1b[0m ${l}\n`); });
  };
  pipe(k.stdout, process.stdout); pipe(k.stderr, process.stderr);
  k.on('exit', (c) => { if (!stopping) { console.log(`[${j.tag}] stopped (code ${c}). Stopping the other one too.`); stop(c || 0); } });
}
process.on('SIGINT', () => stop(0)); process.on('SIGTERM', () => stop(0));
console.log('Starting backend (http://localhost:3001) and frontend (http://localhost:5173). Press Ctrl+C to stop both.');
