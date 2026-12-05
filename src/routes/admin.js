'use strict';

const express = require('express');
const { badRequest, notFound, conflict } = require('../errors');
const { requireAdmin, hashPassword } = require('../auth');
const { validateAccount, validateRole } = require('../validation');

function mapUser(row) {
  return {
    id: Number(row.id),
    username: row.username,
    displayName: row.display_name,
    email: row.email,
    role: row.role,
    isBanned: Number(row.is_banned) === 1,
    createdAt: row.created_at,
    played: row.played !== undefined ? Number(row.played) : 0,
    wins: row.wins !== undefined ? Number(row.wins) : 0,
    points: row.points !== undefined ? Number(row.points) : 0
  };
}

module.exports = function adminRoutes(db) {
  const router = express.Router();
  router.use(requireAdmin(db));

  router.get('/stats', (req, res) => {
    const users = db.prepare('SELECT COUNT(*) AS n FROM users').get();
    const games = db.prepare('SELECT COUNT(*) AS n FROM games').get();
    const completed = db
      .prepare('SELECT COUNT(*) AS n FROM games WHERE completed = 1')
      .get();
    const points = db
      .prepare('SELECT COALESCE(SUM(points), 0) AS n FROM games WHERE completed = 1')
      .get();

    res.json({
      stats: {
        users: Number(users.n),
        games: Number(games.n),
        completed: Number(completed.n),
        points: Number(points.n)
      }
    });
  });

  router.get('/users', (req, res) => {
    const query = String(req.query.q ?? '').trim();
    const like = '%' + query + '%';

    const rows = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.email, u.role, u.is_banned, u.created_at,
                (SELECT COUNT(*) FROM games g WHERE g.user_id = u.id) AS played,
                (SELECT COUNT(*) FROM games g
                  WHERE g.user_id = u.id AND g.completed = 1 AND g.auto_solved = 0) AS wins,
                (SELECT COALESCE(SUM(g.points), 0) FROM games g
                  WHERE g.user_id = u.id AND g.completed = 1) AS points
         FROM users u
         WHERE ? = ''
            OR u.username LIKE ?
            OR u.email LIKE ?
            OR u.display_name LIKE ?
         ORDER BY u.id ASC
         LIMIT 200`
      )
      .all(query, like, like, like);

    res.json({ users: rows.map(mapUser) });
  });

  router.post('/users', (req, res, next) => {
    const body = req.body || {};
    const role = validateRole(body.role ?? 'user');
    if (!role) return next(badRequest('Rol inválido'));

    const { value, errors } = validateAccount(body, { requirePassword: true });
    if (errors.length) return next(badRequest(errors[0]));

    const duplicate = db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
      .get(value.username, value.email);
    if (duplicate) {
      return next(conflict('El usuario o el correo ya están registrados'));
    }

    const isBanned = body.isBanned ? 1 : 0;
    const result = db
      .prepare(
        `INSERT INTO users (username, display_name, email, password_hash, role, is_banned, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        value.username,
        value.displayName,
        value.email,
        hashPassword(value.password),
        role,
        isBanned,
        new Date().toISOString()
      );

    const user = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json({ user: mapUser(user) });
  });

  router.put('/users/:id', (req, res, next) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return next(notFound('Usuario no encontrado'));
    }

    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!target) return next(notFound('Usuario no encontrado'));

    const body = req.body || {};

    const role = body.role !== undefined ? validateRole(body.role) : target.role;
    if (!role) return next(badRequest('Rol inválido'));

    const isBanned =
      body.isBanned !== undefined ? (body.isBanned ? 1 : 0) : Number(target.is_banned);

    if (id === req.user.id && role !== 'admin') {
      return next(badRequest('No puedes quitarte tu propio rol de administrador'));
    }
    if (id === req.user.id && isBanned) {
      return next(badRequest('No puedes bloquear tu propia cuenta'));
    }

    if (target.role === 'admin' && role !== 'admin') {
      const admins = db
        .prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'")
        .get();
      if (Number(admins.n) <= 1) {
        return next(badRequest('Debe existir al menos un administrador'));
      }
    }

    const password = typeof body.password === 'string' ? body.password : '';
    const { value, errors } = validateAccount(
      {
        username: body.username ?? target.username,
        email: body.email ?? target.email,
        displayName: body.displayName ?? target.display_name,
        password
      },
      { requirePassword: false }
    );
    if (errors.length) return next(badRequest(errors[0]));

    const duplicate = db
      .prepare('SELECT id FROM users WHERE (username = ? OR email = ?) AND id <> ?')
      .get(value.username, value.email, id);
    if (duplicate) {
      return next(conflict('El usuario o el correo ya están en uso'));
    }

    const passwordHash = password ? hashPassword(password) : target.password_hash;

    db.prepare(
      `UPDATE users
       SET username = ?, display_name = ?, email = ?, password_hash = ?, role = ?, is_banned = ?
       WHERE id = ?`
    ).run(
      value.username,
      value.displayName,
      value.email,
      passwordHash,
      role,
      isBanned,
      id
    );

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.json({ user: mapUser(updated) });
  });

  router.delete('/users/:id', (req, res, next) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return next(notFound('Usuario no encontrado'));
    }

    const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!target) return next(notFound('Usuario no encontrado'));

    if (id === req.user.id) {
      return next(badRequest('No puedes eliminar tu propia cuenta'));
    }

    if (target.role === 'admin') {
      const admins = db
        .prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'")
        .get();
      if (Number(admins.n) <= 1) {
        return next(badRequest('Debe existir al menos un administrador'));
      }
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ ok: true, deletedId: id });
  });

  return router;
};
