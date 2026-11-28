import {
  authenticateUser,
  createSession,
  createUser,
  deleteSession,
  findUserBySession,
  toPublicUser,
} from "../services/authService.js";
import { clearSessionCookie, setSessionCookie } from "../utils/sessionCookie.js";
import { sendJson } from "../utils/http.js";

function validateEmailAndPassword(email, password) {
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw Object.assign(new Error("Ingresá un correo electrónico válido."), { statusCode: 400 });
  }
  if (password.length < 8 || password.length > 128) {
    throw Object.assign(new Error("La contraseña debe tener entre 8 y 128 caracteres."), { statusCode: 400 });
  }
}

export function register({ request, response, database }) {
  const email = String(request.body.email || "").trim().toLowerCase();
  const password = String(request.body.password || "");
  const username = String(request.body.username || "").trim();

  validateEmailAndPassword(email, password);
  if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(username)) {
    throw Object.assign(new Error("El nombre debe tener entre 3 y 24 letras, números, guiones o guiones bajos."), { statusCode: 400 });
  }

  const user = createUser(database, { username, email, password });
  const token = createSession(database, user.id);
  setSessionCookie(response, token);
  sendJson(response, 201, { user: toPublicUser(user) });
}

export function login({ request, response, database }) {
  const email = String(request.body.email || "").trim().toLowerCase();
  const password = String(request.body.password || "");
  validateEmailAndPassword(email, password);

  const user = authenticateUser(database, email, password);
  const token = createSession(database, user.id);
  setSessionCookie(response, token);
  sendJson(response, 200, { user: toPublicUser(user) });
}

export function me({ request, response, database }) {
  const user = findUserBySession(database, request.headers.cookie);
  if (!user) {
    sendJson(response, 401, { error: "No hay una sesión activa." });
    return;
  }
  sendJson(response, 200, { user: toPublicUser(user) });
}

export function logout({ request, response, database }) {
  deleteSession(database, request.headers.cookie);
  clearSessionCookie(response);
  sendJson(response, 200, { ok: true });
}
