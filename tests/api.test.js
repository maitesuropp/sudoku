'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createDatabase, seedAdmin } = require('../src/db');
const createApp = require('../src/app');

const ADMIN = {
  username: 'admin',
  email: 'admin@test.local',
  password: 'ClaveAdmin123'
};

async function createContext() {
  const db = createDatabase(':memory:');
  const admin = seedAdmin(db, ADMIN);
  const app = createApp({ db });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));

  return {
    db,
    admin,
    server,
    base: 'http://127.0.0.1:' + server.address().port
  };
}

async function dispose(context) {
  await new Promise((resolve) => context.server.close(resolve));
  context.db.close();
}

function makeClient(base) {
  let cookie = '';

  async function request(method, path, body) {
    const options = { method, headers: {} };

    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    if (cookie) options.headers.Cookie = cookie;

    const response = await fetch(base + path, options);
    const setCookies =
      typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : [];

    if (setCookies.length > 0) {
      cookie = setCookies.map((value) => value.split(';')[0]).join('; ');
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      // Sin cuerpo JSON.
    }

    return { status: response.status, data };
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    del: (path) => request('DELETE', path)
  };
}

async function register(base, overrides = {}) {
  const client = makeClient(base);
  const payload = {
    displayName: 'Ana Prueba',
    username: 'ana',
    email: 'ana@test.local',
    password: 'Secreta123',
    ...overrides
  };
  const response = await client.post('/api/auth/register', payload);
  return { client, response };
}

test('registro: valida los datos y evita duplicados', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const client = makeClient(context.base);

  let response = await client.post('/api/auth/register', {
    username: 'ab',
    email: 'ana@test.local',
    password: 'Secreta123'
  });
  assert.equal(response.status, 400);
  assert.match(response.data.error, /usuario/i);

  response = await client.post('/api/auth/register', {
    username: 'valido',
    email: 'no-es-un-correo',
    password: 'Secreta123'
  });
  assert.equal(response.status, 400);
  assert.match(response.data.error, /correo/i);

  response = await client.post('/api/auth/register', {
    username: 'valido',
    email: 'valido@test.local',
    password: 'corta'
  });
  assert.equal(response.status, 400);
  assert.match(response.data.error, /contraseña/i);

  response = await client.post('/api/auth/register', {
    username: 'valido',
    email: 'valido@test.local',
    password: 'solamenteletras'
  });
  assert.equal(response.status, 400);

  const { response: created } = await register(context.base);
  assert.equal(created.status, 201);
  assert.equal(created.data.user.username, 'ana');
  assert.equal(created.data.user.role, 'user');
  assert.equal(created.data.user.totalPoints, 0);
  assert.ok(!('password_hash' in created.data.user));

  response = await client.post('/api/auth/register', {
    username: 'ana',
    email: 'otro@test.local',
    password: 'Secreta123'
  });
  assert.equal(response.status, 409);

  response = await client.post('/api/auth/register', {
    username: 'otro',
    email: 'ana@test.local',
    password: 'Secreta123'
  });
  assert.equal(response.status, 409);
});

test('sesión: login, logout y /me', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const { client } = await register(context.base);

  let response = await client.get('/api/auth/me');
  assert.equal(response.status, 200);
  assert.equal(response.data.user.username, 'ana');

  response = await client.post('/api/auth/login', {
    login: 'ANA@TEST.LOCAL',
    password: 'Secreta123'
  });
  assert.equal(response.status, 200);
  assert.equal(response.data.user.username, 'ana');

  response = await client.post('/api/auth/login', {
    login: 'ana',
    password: 'incorrecta'
  });
  assert.equal(response.status, 401);

  response = await client.post('/api/auth/logout');
  assert.equal(response.status, 200);

  response = await client.get('/api/auth/me');
  assert.equal(response.status, 401);
});

test('las rutas de juego requieren autenticación', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const anonymous = makeClient(context.base);
  assert.equal((await anonymous.get('/api/games')).status, 401);
  assert.equal((await anonymous.post('/api/games', { difficulty: 'facil' })).status, 401);
  assert.equal((await anonymous.get('/api/profile')).status, 401);
});

test('partida completa: movimientos, pista, victoria y puntos', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const { client } = await register(context.base);

  let response = await client.post('/api/games', { difficulty: 'medio' });
  assert.equal(response.status, 201);

  const game = response.data.game;
  const gameId = game.id;
  assert.equal(game.puzzle.length, 81);
  assert.ok(game.puzzle.includes('0'));
  assert.equal(game.hintsLeft, 3);

  const stored = context.db
    .prepare('SELECT puzzle, solution FROM games WHERE id = ?')
    .get(gameId);

  const { puzzle, solution } = stored;
  const rowOf = (index) => Math.floor(index / 9);
  const colOf = (index) => index % 9;

  const givenIndex = puzzle.split('').findIndex((value) => value !== '0');
  response = await client.post('/api/games/' + gameId + '/move', {
    row: rowOf(givenIndex),
    col: colOf(givenIndex),
    value: 5
  });
  assert.equal(response.status, 400);

  response = await client.post('/api/games/' + gameId + '/move', {
    row: 9,
    col: 0,
    value: 1
  });
  assert.equal(response.status, 400);

  const emptyIndex = puzzle.split('').findIndex((value) => value === '0');
  const correctDigit = Number(solution[emptyIndex]);
  const wrongDigit = correctDigit === 9 ? 1 : correctDigit + 1;

  response = await client.post('/api/games/' + gameId + '/move', {
    row: rowOf(emptyIndex),
    col: colOf(emptyIndex),
    value: wrongDigit
  });
  assert.equal(response.status, 200);
  assert.equal(response.data.correct, false);
  assert.equal(response.data.mistakes, 1);

  response = await client.post('/api/games/' + gameId + '/move', {
    row: rowOf(emptyIndex),
    col: colOf(emptyIndex),
    value: correctDigit
  });
  assert.equal(response.data.correct, true);
  assert.equal(response.data.mistakes, 1);

  response = await client.post('/api/games/' + gameId + '/hint', {});
  assert.equal(response.status, 200);
  assert.equal(
    String(response.data.value),
    solution[response.data.row * 9 + response.data.col]
  );
  assert.equal(response.data.hintsLeft, 2);

  // Rellenamos el resto del tablero con la solución.
  for (let index = 0; index < 81; index++) {
    if (puzzle[index] === '0') {
      await client.post('/api/games/' + gameId + '/move', {
        row: rowOf(index),
        col: colOf(index),
        value: Number(solution[index])
      });
    }
  }

  response = await client.post('/api/games/' + gameId + '/finish', {});
  assert.equal(response.status, 200);
  assert.ok(response.data.points > 0);
  assert.ok(response.data.elapsedSeconds >= 1);
  assert.equal(response.data.mistakes, 1);
  assert.equal(response.data.hintsUsed, 1);
  assert.equal(response.data.totalPoints, response.data.points);

  const points = response.data.points;

  // No se puede terminar dos veces.
  response = await client.post('/api/games/' + gameId + '/finish', {});
  assert.equal(response.status, 409);

  response = await client.get('/api/profile');
  assert.equal(response.status, 200);
  assert.equal(response.data.stats.wins, 1);
  assert.equal(response.data.stats.totalPoints, points);
  assert.equal(response.data.stats.played, 1);

  const firstWin = response.data.achievements.find((item) => item.id === 'first_win');
  assert.equal(firstWin.unlocked, true);
  assert.equal(response.data.history.length, 1);
  assert.equal(response.data.history[0].completed, true);
});

test('no se puede terminar un tablero incompleto o incorrecto', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const { client } = await register(context.base);
  const response = await client.post('/api/games', { difficulty: 'facil' });
  const gameId = response.data.game.id;

  let finish = await client.post('/api/games/' + gameId + '/finish', {});
  assert.equal(finish.status, 409);
  assert.match(finish.data.error, /resuelto/i);

  const stored = context.db
    .prepare('SELECT puzzle, solution FROM games WHERE id = ?')
    .get(gameId);

  for (let index = 0; index < 81; index++) {
    if (stored.puzzle[index] !== '0') continue;
    const correct = Number(stored.solution[index]);
    const wrong = correct === 9 ? 1 : correct + 1;
    await client.post('/api/games/' + gameId + '/move', {
      row: Math.floor(index / 9),
      col: index % 9,
      value: wrong
    });
  }

  finish = await client.post('/api/games/' + gameId + '/finish', {});
  assert.equal(finish.status, 409);
  assert.match(finish.data.error, /incorrect|resuelt/i);
});

test('resolver automáticamente completa el tablero pero no suma puntos', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const { client } = await register(context.base);
  const created = await client.post('/api/games', { difficulty: 'facil' });
  const gameId = created.data.game.id;

  let response = await client.post('/api/games/' + gameId + '/solve', {});
  assert.equal(response.status, 200);
  assert.equal(response.data.autoSolved, true);
  assert.equal(response.data.solution.length, 81);

  response = await client.post('/api/games/' + gameId + '/finish', {});
  assert.equal(response.status, 409);

  response = await client.get('/api/profile');
  assert.equal(response.data.stats.wins, 0);
  assert.equal(response.data.stats.autoSolved, 1);
  assert.equal(response.data.stats.totalPoints, 0);

  const firstWin = response.data.achievements.find((item) => item.id === 'first_win');
  assert.equal(firstWin.unlocked, false);
});

test('administración: permisos, CRUD, bloqueo y protección de la propia cuenta', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const { client: userClient } = await register(context.base);

  let response = await userClient.get('/api/admin/users');
  assert.equal(response.status, 403);

  const adminClient = makeClient(context.base);
  response = await adminClient.post('/api/auth/login', {
    login: ADMIN.username,
    password: ADMIN.password
  });
  assert.equal(response.status, 200);
  assert.equal(response.data.user.role, 'admin');

  response = await adminClient.get('/api/admin/stats');
  assert.equal(response.status, 200);
  assert.equal(response.data.stats.users, 2);

  response = await adminClient.post('/api/admin/users', {
    displayName: 'Nuevo Usuario',
    username: 'nuevo',
    email: 'nuevo@test.local',
    password: 'Nuevo1234',
    role: 'user'
  });
  assert.equal(response.status, 201);
  const created = response.data.user;
  assert.equal(created.role, 'user');

  response = await adminClient.post('/api/admin/users', {
    displayName: 'Duplicado',
    username: 'nuevo',
    email: 'otro@test.local',
    password: 'Nuevo1234'
  });
  assert.equal(response.status, 409);

  response = await adminClient.put('/api/admin/users/' + created.id, { role: 'admin' });
  assert.equal(response.status, 200);
  assert.equal(response.data.user.role, 'admin');

  response = await adminClient.put('/api/admin/users/' + created.id, {
    role: 'admin',
    isBanned: true
  });
  assert.equal(response.status, 200);
  assert.equal(response.data.user.isBanned, true);

  const ana = context.db
    .prepare("SELECT id FROM users WHERE username = 'ana'")
    .get();

  response = await adminClient.put('/api/admin/users/' + ana.id, { isBanned: true });
  assert.equal(response.status, 200);

  response = await userClient.get('/api/auth/me');
  assert.equal(response.status, 401);

  response = await userClient.post('/api/auth/login', {
    login: 'ana',
    password: 'Secreta123'
  });
  assert.equal(response.status, 403);

  const adminId = context.db
    .prepare("SELECT id FROM users WHERE username = 'admin'")
    .get().id;

  response = await adminClient.put('/api/admin/users/' + adminId, { role: 'user' });
  assert.equal(response.status, 400);

  response = await adminClient.put('/api/admin/users/' + adminId, { isBanned: true });
  assert.equal(response.status, 400);

  response = await adminClient.del('/api/admin/users/' + adminId);
  assert.equal(response.status, 400);

  response = await adminClient.get('/api/admin/users?q=nuevo');
  assert.equal(response.status, 200);
  assert.equal(response.data.users.length, 1);
  assert.equal(response.data.users[0].username, 'nuevo');
  assert.equal(response.data.users[0].role, 'admin');
  assert.equal(response.data.users[0].isBanned, true);

  response = await adminClient.del('/api/admin/users/' + created.id);
  assert.equal(response.status, 200);

  response = await adminClient.get('/api/admin/users?q=nuevo');
  assert.equal(response.data.users.length, 0);
});

test('un usuario normal no puede acceder a las estadísticas de administración', async (t) => {
  const context = await createContext();
  t.after(() => dispose(context));

  const { client } = await register(context.base);
  const response = await client.get('/api/admin/stats');
  assert.equal(response.status, 403);
});
