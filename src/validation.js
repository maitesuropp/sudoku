'use strict';

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VALID_ROLES = ['user', 'admin'];

function normalizeUsername(value) {
  return String(value ?? '').trim().toLowerCase();
}

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

/**
 * Valida los datos de una cuenta.
 * `requirePassword` se pone en false al editar un usuario sin cambiar contraseña.
 */
function validateAccount(input = {}, { requirePassword = true } = {}) {
  const username = normalizeUsername(input.username);
  const email = normalizeEmail(input.email);
  const password = String(input.password ?? '');
  const displayName =
    String(input.displayName ?? input.display_name ?? '').trim() || username;

  const errors = [];

  if (!USERNAME_RE.test(username)) {
    errors.push('El usuario debe tener entre 3 y 20 caracteres: letras, números o guion bajo.');
  }
  if (!EMAIL_RE.test(email) || email.length > 120) {
    errors.push('Introduce un correo electrónico válido.');
  }
  if (displayName.length < 2 || displayName.length > 40) {
    errors.push('El nombre debe tener entre 2 y 40 caracteres.');
  }

  const mustCheckPassword = requirePassword || password.length > 0;
  if (mustCheckPassword) {
    if (password.length < 8 || password.length > 72) {
      errors.push('La contraseña debe tener entre 8 y 72 caracteres.');
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.push('La contraseña debe incluir al menos una letra y un número.');
    }
  }

  return {
    value: { username, email, password, displayName },
    errors
  };
}

function validateRole(role) {
  const normalized = String(role ?? 'user').trim().toLowerCase();
  return VALID_ROLES.includes(normalized) ? normalized : null;
}

module.exports = {
  VALID_ROLES,
  normalizeUsername,
  normalizeEmail,
  validateAccount,
  validateRole
};
