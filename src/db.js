'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL COLLATE NOCASE UNIQUE,
    display_name  TEXT NOT NULL,
    email         TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_banned     INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS games (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    difficulty      TEXT NOT NULL,
    puzzle          TEXT NOT NULL,
    solution        TEXT NOT NULL,
    board           TEXT NOT NULL,
    elapsed_seconds INTEGER NOT NULL DEFAULT 0,
    mistakes        INTEGER NOT NULL DEFAULT 0,
    hints_used      INTEGER NOT NULL DEFAULT 0,
    completed       INTEGER NOT NULL DEFAULT 0,
    auto_solved     INTEGER NOT NULL DEFAULT 0,
    points          INTEGER NOT NULL DEFAULT 0,
    started_at      TEXT NOT NULL,
    completed_at    TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_games_user ON games(user_id, completed);
  CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
`;

/** Abre (y crea si hace falta) la base de datos SQLite. */
function createDatabase(filename = ':memory:') {
  if (filename !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(filename)), { recursive: true });
  }

  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON;');
  if (filename !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec(SCHEMA);
  return db;
}

/**
 * Crea la cuenta de administrador inicial si no existe ningún admin.
 * Devuelve las credenciales creadas o null si ya había un admin.
 */
function seedAdmin(db, options = {}) {
  const username = String(options.username || 'admin').trim().toLowerCase();
  const email = String(options.email || 'admin@sudoku.local').trim().toLowerCase();
  const displayName = String(options.displayName || 'Administrador').trim();
  const generatedPassword = !options.password;
  const password = String(
    options.password || crypto.randomBytes(12).toString('hex')
  );

  const existing = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (existing) return null;

  const hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      `INSERT INTO users (username, display_name, email, password_hash, role, is_banned, created_at)
       VALUES (?, ?, ?, ?, 'admin', 0, ?)`
    )
    .run(username, displayName, email, hash, new Date().toISOString());

  return {
    id: Number(result.lastInsertRowid),
    username,
    email,
    password,
    generatedPassword
  };
}

module.exports = { createDatabase, seedAdmin };
