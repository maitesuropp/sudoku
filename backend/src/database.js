import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Por defecto, SQLite guarda toda la base en este archivo.
const databasePath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../data/sudoku.sqlite",
);

export function openDatabase(path = databasePath) {
  // Crea la carpeta data si todavía no existe.
  mkdirSync(dirname(path), { recursive: true });

  const database = new DatabaseSync(path);

  // PRAGMA activa claves foráneas. Las tablas se crean solo la primera vez.
  database.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'player'
        CHECK(role IN ('player', 'admin')),
      wins INTEGER NOT NULL DEFAULT 0,
      total_points INTEGER NOT NULL DEFAULT 0,
      best_time INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
  `);

  return database;
}
