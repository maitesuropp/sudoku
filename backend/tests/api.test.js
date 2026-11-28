import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EventEmitter } from "node:events";
import { openDatabase } from "../src/database.js";
import { createApiServer } from "../src/server.js";

describe("Sudoku API accounts", () => {
  let directory;
  let database;
  let server;
  let cookie;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "sudoku-test-"));
    database = openDatabase(join(directory, "test.sqlite"));
    server = createApiServer({ database });
    cookie = "";
  });

  afterEach(() => {
    server.removeAllListeners();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });

  async function request(url, { method = "GET", body, headers = {} } = {}) {
    const request = new EventEmitter();
    request.url = url;
    request.method = method;
    request.headers = { ...(cookie ? { cookie } : {}), ...headers };
    request[Symbol.asyncIterator] = async function* () {
      if (body !== undefined) yield Buffer.from(JSON.stringify(body));
    };

    let status;
    const responseHeaders = {};
    let responseBody;
    const response = {
      writeHead(code, values) { status = code; Object.assign(responseHeaders, values); },
      setHeader(key, value) { responseHeaders[key] = value; },
      end(value) { responseBody = JSON.parse(value); },
    };
    server.emit("request", request, response);
    while (responseBody === undefined) await new Promise((resolve) => setImmediate(resolve));
    if (responseHeaders["Set-Cookie"]) cookie = responseHeaders["Set-Cookie"].split(";", 1)[0];
    return { status, body: responseBody };
  }

  it("registra una cuenta, guarda una victoria y cierra sesión", async () => {
    const created = await request("/api/auth/register", {
      method: "POST", body: { username: "maite_1", email: "maite@example.com", password: "contrasena-segura" },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.user.username, "maite_1");
    assert.equal("password_hash" in created.body.user, false);

    const me = await request("/api/auth/me");
    assert.equal(me.body.user.stats.wins, 0);

    const win = await request("/api/profile/wins", {
      method: "POST", body: { points: 850, seconds: 50, assisted: false },
    });
    assert.deepEqual(win.body.stats, { wins: 1, totalPoints: 850, bestTime: 50 });

    await request("/api/auth/logout", { method: "POST" });
    const loggedOut = await request("/api/auth/me");
    assert.equal(loggedOut.status, 401);
  });

  it("rechaza contraseñas débiles y correos duplicados", async () => {
    const weak = await request("/api/auth/register", {
      method: "POST", body: { username: "maite_1", email: "maite@example.com", password: "123" },
    });
    assert.equal(weak.status, 400);

    const account = { username: "maite_1", email: "maite@example.com", password: "contrasena-segura" };
    await request("/api/auth/register", { method: "POST", body: account });
    const duplicate = await request("/api/auth/register", { method: "POST", body: account });
    assert.equal(duplicate.status, 409);
  });

  it("requiere sesión para guardar resultados y no permite partidas asistidas", async () => {
    const unauthenticated = await request("/api/profile/wins", {
      method: "POST", body: { points: 100, seconds: 20 },
    });
    assert.equal(unauthenticated.status, 401);
    await request("/api/auth/register", {
      method: "POST", body: { username: "maite_1", email: "maite@example.com", password: "contrasena-segura" },
    });
    const assisted = await request("/api/profile/wins", {
      method: "POST", body: { points: 0, seconds: 20, assisted: true },
    });
    assert.equal(assisted.status, 400);
  });
});
