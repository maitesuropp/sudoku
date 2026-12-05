'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { unauthorized, forbidden } = require('./errors');

const SESSION_COOKIE = 'sudoku_session';
const DEFAULT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseCookies(header) {
  const cookies = {};
  if (!header) return cookies;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;

    const name = part.slice(0, separator).trim();
    if (!name) continue;

    const rawValue = part.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }
  return cookies;
}

function getSessionToken(req) {
  return parseCookies(req.headers.cookie)[SESSION_COOKIE] || null;
}

function createSession(db, userId, ttlMs = DEFAULT_SESSION_TTL_MS) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();

  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(hashToken(token), userId, new Date(now).toISOString(), now + ttlMs);

  return { token, expiresAt: now + ttlMs };
}

function destroySession(db, token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

/** Devuelve la fila del usuario autenticado (o null). */
function getUserFromRequest(db, req) {
  const token = getSessionToken(req);
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT u.*, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(hashToken(token));

  if (!row) return null;

  if (Number(row.expires_at) < Date.now()) {
    destroySession(db, token);
    return null;
  }

  if (Number(row.is_banned) === 1) return null;
  return row;
}

function publicUser(row) {
  return {
    id: Number(row.id),
    username: row.username,
    displayName: row.display_name,
    email: row.email,
    role: row.role,
    isBanned: Number(row.is_banned) === 1,
    createdAt: row.created_at
  };
}

function setSessionCookie(res, token, ttlMs = DEFAULT_SESSION_TTL_MS, secure = false) {
  const parts = [
    SESSION_COOKIE + '=' + token,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=' + Math.floor(ttlMs / 1000)
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res, secure = false) {
  const parts = [
    SESSION_COOKIE + '=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function requireAuth(db) {
  return (req, res, next) => {
    const user = getUserFromRequest(db, req);
    if (!user) return next(unauthorized());
    req.user = publicUser(user);
    req.sessionToken = getSessionToken(req);
    next();
  };
}

function requireAdmin(db) {
  return (req, res, next) => {
    const user = getUserFromRequest(db, req);
    if (!user) return next(unauthorized());
    if (user.role !== 'admin') return next(forbidden());
    req.user = publicUser(user);
    req.sessionToken = getSessionToken(req);
    next();
  };
}

module.exports = {
  SESSION_COOKIE,
  DEFAULT_SESSION_TTL_MS,
  hashPassword,
  verifyPassword,
  hashToken,
  parseCookies,
  getSessionToken,
  createSession,
  destroySession,
  getUserFromRequest,
  publicUser,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  requireAdmin
};
