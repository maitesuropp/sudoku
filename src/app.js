'use strict';

const path = require('node:path');
const express = require('express');
const { ApiError } = require('./errors');

const authRoutes = require('./routes/auth');
const gameRoutes = require('./routes/games');
const profileRoutes = require('./routes/profile');
const adminRoutes = require('./routes/admin');

/**
 * Crea la aplicación Express con todas las rutas y el front-end estático.
 * Recibe la base de datos ya abierta para facilitar los tests.
 */
function createApp({ db, config = {} } = {}) {
  if (!db) throw new Error('createApp requiere una base de datos');

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '200kb' }));

  app.use('/api/auth', authRoutes(db, config));
  app.use('/api/games', gameRoutes(db));
  app.use('/api/profile', profileRoutes(db));
  app.use('/api/admin', adminRoutes(db));

  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use('/api', (req, res, next) => {
    next(new ApiError(404, 'Ruta no encontrada'));
  });

  // Manejador central de errores.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: err.message });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Cuerpo JSON inválido' });
    }
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = createApp;
