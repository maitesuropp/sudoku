'use strict';

const path = require('node:path');
const { createDatabase, seedAdmin } = require('./db');
const createApp = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'sudoku.db');

const db = createDatabase(DB_PATH);

const admin = seedAdmin(db, {
  username: process.env.ADMIN_USERNAME,
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
  displayName: process.env.ADMIN_NAME
});

const app = createApp({
  db,
  config: {
    secureCookies: process.env.COOKIE_SECURE === '1',
    sessionTtlMs: Number(process.env.SESSION_TTL_MS) || undefined
  }
});

const server = app.listen(PORT, () => {
  console.log('');
  console.log('  Sudoku disponible en http://localhost:' + PORT);
  console.log('');

  if (admin) {
    console.log('  Se ha creado la cuenta de administrador:');
    console.log('    usuario:    ' + admin.username);
    console.log('    contraseña: ' + admin.password);
    console.log('  Cámbiala después de iniciar sesión.');
    console.log('');
  }

  if (process.env.NODE_ENV !== 'production' &&
      !process.env.ADMIN_PASSWORD &&
      admin) {
    console.log('  Aviso: contraseña de admin por defecto. Usa ADMIN_PASSWORD para cambiarla.');
    console.log('');
  }
});

let closing = false;

function shutdown() {
  if (closing) return;
  closing = true;
  server.close(() => {
    try {
      db.close();
    } catch {
      // La base de datos ya estaba cerrada.
    }
    process.exit(0);
  });

  // Cierra a la fuerza si alguna conexión se queda abierta.
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
