import { closeSync, lstatSync, mkdirSync, openSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { LocalIdentity } from '../contracts/project.js';
import type { Project } from '../geniffy/bindings.js';
import { hash } from '../geniffy/safety.js';
import { MemoryError } from './provider.js';

export function checked<T>(operation: () => T): T {
  try { return operation(); }
  catch (error) {
    if (error instanceof MemoryError) throw error;
    const code = Number((error as { errcode?: number })?.errcode) & 255;
    if (code === 5 || code === 6) throw new MemoryError(503, 'LOCAL_BUSY');
    if (code === 11 || code === 26) throw new MemoryError(503, 'LOCAL_CORRUPT');
    throw new MemoryError(503, 'LOCAL_UNAVAILABLE');
  }
}

export function transaction<T>(db: DatabaseSync, operation: () => T) {
  return checked(() => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = operation();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch { throw new MemoryError(503, 'LOCAL_WRITE_UNCONFIRMED'); }
      throw error;
    }
  });
}

export function localDirectory(project: Project, home = homedir()) {
  LocalIdentity.parse({ projectId: project.projectId, provider: project.provider.kind });
  const profile = join(realpathSync.native(home), '.devrecall');
  const directory = join(profile, 'memory');
  const rel = relative(project.root, profile);
  if (!isAbsolute(rel) && rel.split(/[\\/]/)[0] !== '..') throw new MemoryError(403, 'PROFILE_IN_REPOSITORY');
  for (const path of [profile, directory]) {
    if (!lstatSync(path, { throwIfNoEntry: false })) mkdirSync(path, { mode: 0o700, recursive: true });
    const info = lstatSync(path);
    if (!info.isDirectory() || realpathSync.native(path) !== path ||
        (process.platform !== 'win32' && (info.mode & 0o077))) throw new MemoryError(403, 'INVALID_PROFILE');
  }
  return directory;
}

function migrate(db: DatabaseSync, project: Project, created: boolean) {
  let version = db.prepare('PRAGMA user_version').get()?.user_version;
  const owner = hash(JSON.stringify([project.projectId, project.root, project.worktree]));
  if (version === 0 && created) {
    db.exec(`
      CREATE TABLE scope (singleton INTEGER PRIMARY KEY CHECK(singleton=1), project TEXT NOT NULL UNIQUE,
        owner TEXT NOT NULL) STRICT;
      CREATE TABLE records (
        seq INTEGER PRIMARY KEY, project TEXT NOT NULL REFERENCES scope(project), id TEXT NOT NULL,
        kind TEXT NOT NULL CHECK(kind IN ('engineering','handoff','synthetic')), incident TEXT,
        stamp TEXT NOT NULL, revision TEXT NOT NULL CHECK(length(revision)=64),
        payload TEXT NOT NULL CHECK(json_valid(payload) AND length(CAST(payload AS BLOB))<=30000),
        description TEXT NOT NULL, terms TEXT NOT NULL, UNIQUE(project,id)
      ) STRICT;
      CREATE INDEX recent ON records(project,stamp DESC,id);
      CREATE INDEX linked ON records(project,incident,stamp DESC,id);
      PRAGMA user_version=1;`);
    db.prepare('INSERT INTO scope VALUES(1,?,?)').run(project.projectId, owner);
    version = 1;
  }
  if (version !== 1 && version !== 2) throw new MemoryError(503, 'LOCAL_SCHEMA_UNSUPPORTED');
  const scope = db.prepare('SELECT project,owner FROM scope WHERE singleton=1').get();
  if (scope?.project !== project.projectId || scope.owner !== owner) throw new MemoryError(403, 'PROJECT_MISMATCH');
  // Old rows carry no proof of origin. Treat them like imports.
  if (version === 1) db.exec(`
    ALTER TABLE records ADD COLUMN imported INTEGER NOT NULL DEFAULT 1 CHECK(imported IN (0,1));
    PRAGMA user_version=2;`);
  db.exec('CREATE INDEX IF NOT EXISTS exact_recent ON records(project,description,stamp DESC,id)');
  let fts = true;
  try {
    db.exec('CREATE VIRTUAL TABLE temp.fts_probe USING fts5(body); DROP TABLE temp.fts_probe');
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('no such module: fts5')) throw error;
    fts = false;
  }
  const indexed = db.prepare("SELECT 1 FROM sqlite_schema WHERE name='terms_fts'").get();
  if (indexed && !fts) throw new MemoryError(503, 'LOCAL_FTS_REQUIRED');
  if (fts && !indexed) db.exec(`
    CREATE VIRTUAL TABLE terms_fts USING fts5(terms);
    INSERT INTO terms_fts(rowid,terms) SELECT seq,terms FROM records;`);
  if (fts) {
    db.exec("INSERT INTO terms_fts(terms_fts) VALUES('integrity-check')");
    if (db.prepare(`SELECT 1 FROM records r LEFT JOIN terms_fts f ON f.rowid=r.seq
      WHERE r.terms IS NOT f.terms LIMIT 1`).get()) throw new MemoryError(503, 'LOCAL_CORRUPT');
  }
  return fts;
}

export function openDatabase(project: Project, home: string) {
  return checked(() => {
    const sqlite = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite') | undefined;
    if (!sqlite?.DatabaseSync) throw new MemoryError(503, 'LOCAL_SQLITE_REQUIRED');
    const file = join(localDirectory(project, home), project.projectId + '.sqlite');
    let created = false;
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      const info = lstatSync(file + suffix, { throwIfNoEntry: false });
      if (!info) continue;
      if (!info.isFile() || info.nlink !== 1 || (process.platform !== 'win32' && (info.mode & 0o077))) {
        throw new MemoryError(403, 'INVALID_PROFILE');
      }
      if (!suffix && info.size === 0) throw new MemoryError(503, 'LOCAL_CORRUPT');
    }
    if (!lstatSync(file, { throwIfNoEntry: false })) {
      closeSync(openSync(file, 'wx', 0o600));
      created = true;
    }
    const db = new sqlite.DatabaseSync(file);
    try {
      db.exec('PRAGMA busy_timeout=750; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL');
      if (db.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok') throw new MemoryError(503, 'LOCAL_CORRUPT');
      const fts = transaction(db, () => migrate(db, project, created));
      if (db.prepare('PRAGMA journal_mode=WAL').get()?.journal_mode !== 'wal') throw new MemoryError(503, 'LOCAL_WAL_REQUIRED');
      return { db, fts };
    } catch (error) {
      db.close();
      throw error;
    }
  });
}
