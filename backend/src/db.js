/**
 * db.js - THE DATABASE (SQLite file)
 *
 * Opens the database, creates the tables and gives small helper objects to read/write them.
 *
 * Tables:
 *   users        login accounts (password is stored hashed, never as text)
 *   inspections  one row per receiving (the whole inspection is saved as JSON in "data")
 *   suppliers    one row per supplier, with its models and parts inside the JSON
 *   settings     shared settings, e.g. the AQL tables (key "aql")
 *   meta         internal counters ("seq") and the generated token secret
 *
 * Every write gets a new "seq" number. Browsers ask "what changed after seq N?" to stay in sync.
 * Deleting only marks the row as deleted (a "tombstone") so other browsers learn about the delete.
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT OR IGNORE INTO meta (key, value) VALUES ('seq', '0');
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('admin','manager','executive','inspector','viewer')),
      pass_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS inspections (id TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL, seq INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT, deleted INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS suppliers   (name TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL, seq INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT, deleted INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS settings    (key TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL, seq INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT, deleted INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS idx_insp_seq ON inspections(seq);
    CREATE INDEX IF NOT EXISTS idx_sup_seq ON suppliers(seq);
    CREATE INDEX IF NOT EXISTS idx_set_seq ON settings(seq);
  `);
  // older databases only allow admin / inspector / viewer: rebuild the users table once (keeps every account)
  const usersSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()?.sql || '';
  if (!usersSql.includes("'executive'")) {
    db.exec(`
      BEGIN IMMEDIATE;
      ALTER TABLE users RENAME TO users_old;
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL CHECK (role IN ('admin','manager','executive','inspector','viewer')),
        pass_hash TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL
      );
      INSERT INTO users (id, username, name, role, pass_hash, active, created_at)
        SELECT id, username, name, role, pass_hash, active, created_at FROM users_old;
      DROP TABLE users_old;
      COMMIT;
    `);
  }
  // stamp image (data URL) for each user, added later: add the column once to older databases
  if (!db.prepare("PRAGMA table_info(users)").all().some((c) => c.name === 'stamp')) db.exec("ALTER TABLE users ADD COLUMN stamp TEXT NOT NULL DEFAULT ''");
  return db;
}

export function makeRepo(db) {
  const getMeta = (k) => db.prepare('SELECT value FROM meta WHERE key = ?').get(k)?.value;
  const setMeta = (k, v) => db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, String(v));
  const currentSeq = () => Number(getMeta('seq'));
  const nextSeq = () => { const n = currentSeq() + 1; setMeta('seq', n); return n; };

  // run several statements as one all-or-nothing step
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  // generic helper for the three "JSON document" tables
  function docTable(table, keyCol) {
    const q = {
      get: db.prepare(`SELECT * FROM ${table} WHERE ${keyCol} = ?`),
      list: db.prepare(`SELECT * FROM ${table} WHERE deleted = 0 ORDER BY ${keyCol}`),
      since: db.prepare(`SELECT * FROM ${table} WHERE seq > ? ORDER BY seq`),
      insert: db.prepare(`INSERT INTO ${table} (${keyCol}, data, version, seq, updated_at, updated_by, deleted) VALUES (?, ?, ?, ?, ?, ?, 0)`),
      update: db.prepare(`UPDATE ${table} SET data = ?, version = ?, seq = ?, updated_at = ?, updated_by = ?, deleted = 0 WHERE ${keyCol} = ?`),
      tomb: db.prepare(`UPDATE ${table} SET deleted = 1, version = ?, seq = ?, updated_at = ?, updated_by = ? WHERE ${keyCol} = ?`),
    };
    const shape = (r) => r && ({
      key: r[keyCol], version: r.version, seq: r.seq, deleted: !!r.deleted,
      updatedAt: r.updated_at, updatedBy: r.updated_by, data: JSON.parse(r.data),
    });
    return {
      get: (key) => { const r = shape(q.get.get(key)); return r && !r.deleted ? r : null; },
      list: () => q.list.all().map(shape),
      since: (seq) => q.since.all(seq).map(shape),
      // create or replace one document, returns the new version and seq
      put(key, data, by) {
        return tx(() => {
          const old = q.get.get(key);
          const seq = nextSeq(), now = Date.now(), json = JSON.stringify(data);
          if (!old) { q.insert.run(key, json, 1, seq, now, by); return { key, version: 1, seq }; }
          const version = old.version + 1;
          q.update.run(json, version, seq, now, by, key);
          return { key, version, seq };
        });
      },
      // mark as deleted; returns null when it did not exist
      remove(key, by) {
        return tx(() => {
          const old = q.get.get(key);
          if (!old || old.deleted) return null;
          const seq = nextSeq(), version = old.version + 1;
          q.tomb.run(version, seq, Date.now(), by, key);
          return { key, version, seq };
        });
      },
    };
  }

  return {
    getMeta, setMeta, currentSeq, tx,
    inspections: docTable('inspections', 'id'),
    suppliers: docTable('suppliers', 'name'),
    settings: docTable('settings', 'key'),
    users: {
      count: () => db.prepare('SELECT COUNT(*) c FROM users').get().c,
      byId: (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id),
      byName: (u) => db.prepare('SELECT * FROM users WHERE username = ?').get(u),
      list: () => db.prepare('SELECT id, username, name, role, active, created_at, stamp FROM users ORDER BY username').all(),
      create: (u) => db.prepare('INSERT INTO users (username, name, role, pass_hash, active, created_at) VALUES (?, ?, ?, ?, 1, ?)')
        .run(u.username, u.name || '', u.role, u.passHash, Date.now()).lastInsertRowid,
      update: (id, f) => {
        const sets = [], vals = [];
        for (const [col, v] of Object.entries(f)) { sets.push(`${col} = ?`); vals.push(v); }
        if (sets.length) db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...vals, id);
      },
      remove: (id) => db.prepare('DELETE FROM users WHERE id = ?').run(id),
      activeAdmins: () => db.prepare("SELECT COUNT(*) c FROM users WHERE role = 'admin' AND active = 1").get().c,
    },
  };
}
