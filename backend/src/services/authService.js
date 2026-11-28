import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { readSessionToken } from "../utils/sessionCookie.js";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    stats: {
      wins: user.wins,
      totalPoints: user.total_points,
      bestTime: user.best_time,
    },
  };
}

export function toPublicUser(user) {
  return publicUser(user);
}

// SQL INSERT: guarda el usuario. La contraseña nunca se guarda en texto legible.
export function createUser(database, { username, email, password }) {
  const salt = randomBytes(16).toString("hex");
  const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;

  try {
    // Los ? son parámetros: SQLite coloca aquí los valores sin concatenar SQL.
    const result = database
      .prepare("INSERT INTO users(username, email, password_hash) VALUES (?, ?, ?)")
      .run(username, email, passwordHash);

    // SQL SELECT: recupera la fila recién insertada usando su id.
    return database
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(Number(result.lastInsertRowid));
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) {
      throw Object.assign(new Error("Ese correo o nombre de usuario ya está registrado."), {
        statusCode: 409,
      });
    }
    throw error;
  }
}

export function authenticateUser(database, email, password) {
  // SQL SELECT: busca la cuenta por correo.
  const user = database.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user) throw Object.assign(new Error("Correo o contraseña incorrectos."), { statusCode: 401 });

  const [salt, savedHash] = user.password_hash.split(":");
  const submittedHash = scryptSync(password, salt, 64);
  const hashesMatch = timingSafeEqual(submittedHash, Buffer.from(savedHash, "hex"));

  if (!hashesMatch) {
    throw Object.assign(new Error("Correo o contraseña incorrectos."), { statusCode: 401 });
  }

  return user;
}

export function createSession(database, userId) {
  // El navegador recibe el token original; en SQLite guardamos solo su hash.
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + SESSION_DURATION_MS;

  database
    .prepare("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .run(tokenHash, userId, expiresAt);

  return token;
}

export function findUserBySession(database, cookieHeader) {
  const token = readSessionToken(cookieHeader);
  if (!token) return null;

  // JOIN relaciona la sesión con la cuenta dueña del user_id.
  return database.prepare(`
    SELECT users.*
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(hashToken(token), Date.now()) || null;
}

export function deleteSession(database, cookieHeader) {
  const token = readSessionToken(cookieHeader);
  if (!token) return;

  // SQL DELETE: al cerrar sesión borramos la sesión activa.
  database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}
