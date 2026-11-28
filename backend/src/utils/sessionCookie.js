export function readSessionToken(cookieHeader = "") {
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("sudoku_session="));

  return cookie ? decodeURIComponent(cookie.slice("sudoku_session=".length)) : null;
}

export function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `sudoku_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure}`,
  );
}

export function clearSessionCookie(response) {
  response.setHeader(
    "Set-Cookie",
    "sudoku_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
  );
}
