'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { badRequest, conflict, unauthorized, forbidden } = require('../errors');
const { validateAccount } = require('../validation');
const {
  DEFAULT_SESSION_TTL_MS,
  createSession,
  destroySession,
  getSessionToken,
  getUserFromRequest,
  publicUser,
  setSessionCookie,
  clearSessionCookie,
  requireAuth
} = require('../auth');

module.exports = function authRoutes(db, config = {}) {
  const router = express.Router();
  const ttlMs = config.sessionTtlMs || DEFAULT_SESSION_TTL_MS;
  const secureCookies = Boolean(config.secureCookies);

  function totalPointsFor(userId) {
    const row = db
      .prepare(
        'SELECT COALESCE(SUM(points), 0) AS total FROM games WHERE user_id = ? AND completed = 1'
      )
      .get(userId);
    return Number(row.total);
  }

  router.post('/register', (req, res, next) => {
    const { value, errors } = validateAccount(req.body || {}, { requirePassword: true });
    if (errors.length) return next(badRequest(errors[0]));

    const duplicate = db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
      .get(value.username, value.email);
    if (duplicate) return next(conflict('El usuario o el correo ya están registrados'));

    const hash = bcrypt.hashSync(value.password, 10);
    const result = db
      .prepare(
        `INSERT INTO users (username, display_name, email, password_hash, role, is_banned, created_at)
         VALUES (?, ?, ?, ?, 'user', 0, ?)`
      )
      .run(value.username, value.displayName, value.email, hash, new Date().toISOString());

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    const session = createSession(db, user.id, ttlMs);
    setSessionCookie(res, session.token, ttlMs, secureCookies);

    res.status(201).json({ user: { ...publicUser(user), totalPoints: 0 } });
  });

  router.post('/login', (req, res, next) => {
    const login = String(req.body?.login ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!login || !password) {
      return next(badRequest('Introduce tu usuario y contraseña'));
    }

    const user = db
      .prepare('SELECT * FROM users WHERE username = ? OR email = ?')
      .get(login, login);

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return next(unauthorized('Usuario o contraseña incorrectos'));
    }
    if (Number(user.is_banned) === 1) {
      return next(forbidden('Tu cuenta está bloqueada. Contacta con el administrador.'));
    }

    const session = createSession(db, user.id, ttlMs);
    setSessionCookie(res, session.token, ttlMs, secureCookies);

    res.json({ user: { ...publicUser(user), totalPoints: totalPointsFor(user.id) } });
  });

  router.post('/logout', (req, res) => {
    destroySession(db, getSessionToken(req));
    clearSessionCookie(res, secureCookies);
    res.json({ ok: true });
  });

  router.get('/me', requireAuth(db), (req, res) => {
    res.json({ user: { ...req.user, totalPoints: totalPointsFor(req.user.id) } });
  });

  return router;
};
