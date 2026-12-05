'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createDatabase, seedAdmin } = require('../src/db');

test('el admin inicial genera una contraseña aleatoria si no se proporciona', () => {
  const db = createDatabase(':memory:');

  const admin = seedAdmin(db);
  assert.ok(admin, 'debe crear el administrador');
  assert.equal(admin.username, 'admin');
  assert.equal(admin.generatedPassword, true);
  assert.match(admin.password, /^[a-f0-9]{24}$/, 'contraseña aleatoria de 24 caracteres hex');

  const hash = db
    .prepare('SELECT password_hash FROM users WHERE id = ?')
    .get(admin.id).password_hash;
  assert.notEqual(hash, admin.password, 'no debe guardarse en texto plano');

  const second = seedAdmin(db);
  assert.equal(second, null, 'no debe crear otro admin si ya existe uno');

  db.close();
});

test('seedAdmin respeta la contraseña indicada', () => {
  const db = createDatabase(':memory:');

  const admin = seedAdmin(db, { password: 'MiClaveSegura123' });
  assert.equal(admin.password, 'MiClaveSegura123');
  assert.equal(admin.generatedPassword, false);

  db.close();
});
