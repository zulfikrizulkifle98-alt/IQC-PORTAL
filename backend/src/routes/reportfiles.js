/**
 * routes/reportfiles.js - SUPPLIER INSPECTION REPORT FILES (PDF / photo) AND READING THEM
 *
 *   POST /api/report-files            { name, mime, data(base64) }   -> { id, name, mime, size }   (admin / manager / inspector)
 *   GET  /api/report-files/:id                                        -> { name, mime, data(base64) }
 *   POST /api/report-files/:id/read                                   -> { engine, text }
 *
 * Files are kept on disk next to the database (data/report-files/). Reading the text of a report tries, in order:
 *   1. Ollama with a vision model, if OLLAMA_URL is set (OLLAMA_MODEL, default "llama3.2-vision")
 *   2. pdftotext for a PDF that has real text
 *   3. tesseract (OCR) for a photo or a scanned PDF, if installed on the server
 * If none of these exist, engine is "none" and the Catalog/IQC person keys the values from the report by hand.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { HttpError, reply } from '../http.js';

const TYPES = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
const MAX = 12 * 1024 * 1024;

export function reportFileRoutes(router, { config }) {
  const dir = config.dbPath === ':memory:' ? path.join(os.tmpdir(), 'iqc-report-files-test') : path.join(path.dirname(config.dbPath), 'report-files');
  const find = (id) => {
    if (!/^[a-f0-9]{24}$/.test(id)) throw new HttpError(404, 'File not found.');
    const f = fs.existsSync(dir) ? fs.readdirSync(dir).find((n) => n.startsWith(id + '.') && !n.endsWith('.json')) : null;
    if (!f) throw new HttpError(404, 'File not found.');
    const meta = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
    return { file: path.join(dir, f), meta };
  };

  router.add('POST', '/report-files', ({ body }) => {
    const mime = String(body?.mime || '');
    const ext = TYPES[mime];
    if (!ext) throw new HttpError(400, 'Only PDF, JPG or PNG files are accepted.');
    const buf = Buffer.from(String(body?.data || ''), 'base64');
    if (!buf.length) throw new HttpError(400, 'The file is empty.');
    if (buf.length > MAX) throw new HttpError(413, 'The file is too large (12 MB at most).');
    fs.mkdirSync(dir, { recursive: true });
    const id = crypto.randomBytes(12).toString('hex');
    const name = String(body?.name || 'report' + ext).replace(/[^\w .()-]/g, '_').slice(0, 80);
    fs.writeFileSync(path.join(dir, id + ext), buf);
    fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify({ name, mime, size: buf.length }));
    return reply(201, { id, name, mime, size: buf.length });
  }, { roles: ['admin', 'manager', 'inspector'] });

  router.add('GET', '/report-files/:id', ({ params }) => {
    const { file, meta } = find(params.id);
    return { ...meta, data: fs.readFileSync(file).toString('base64') };
  });

  router.add('POST', '/report-files/:id/read', async ({ params }) => {
    const { file, meta } = find(params.id);
    return await readText(file, meta.mime);
  }, { roles: ['admin', 'manager', 'inspector'] });
}

const has = (cmd) => { try { execFileSync('which', [cmd], { stdio: 'ignore' }); return true; } catch { return false; } };
const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', timeout: 90_000, maxBuffer: 10 * 1024 * 1024 });

async function readText(file, mime) {
  const isPdf = mime === 'application/pdf';
  // 1. PDF with real text
  if (isPdf && has('pdftotext')) {
    try { const t = run('pdftotext', ['-layout', file, '-']); if (t.replace(/\s/g, '').length > 40) return { engine: 'pdftotext', text: t }; } catch { /* scanned */ }
  }
  // images to read: the photo itself, or each page of a scanned PDF
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'iqc-read-'));
  try {
    let images = [file];
    if (isPdf) {
      if (!has('pdftoppm')) return { engine: 'none', text: '' };
      run('pdftoppm', ['-r', '200', '-png', '-l', '4', file, path.join(tmp, 'p')]);
      images = fs.readdirSync(tmp).filter((n) => n.endsWith('.png')).sort().map((n) => path.join(tmp, n));
    }
    if (process.env.OLLAMA_URL) {
      try {
        let out = '';
        for (const img of images) {
          const r = await fetch(process.env.OLLAMA_URL.replace(/\/$/, '') + '/api/generate', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: process.env.OLLAMA_MODEL || 'llama3.2-vision', stream: false,
              prompt: 'Transcribe every measurement and inspection result in this supplier inspection report as plain text, one per line, like "Thickness 2.1 mm". Keep the numbers exactly.',
              images: [fs.readFileSync(img).toString('base64')] }),
          });
          out += ((await r.json()).response || '') + '\n';
        }
        if (out.trim()) return { engine: 'ollama', text: out };
      } catch { /* fall through to OCR */ }
    }
    if (has('tesseract')) {
      let out = '';
      for (const img of images) out += run('tesseract', [img, 'stdout', '--psm', '6']) + '\n';
      return { engine: 'tesseract', text: out };
    }
    return { engine: 'none', text: '' };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
