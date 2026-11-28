import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openDatabase } from "./database.js";
import { authRoutes } from "./routes/authRoutes.js";
import { profileRoutes } from "./routes/profileRoutes.js";
import { readJsonBody, sendError, sendJson } from "./utils/http.js";

const PORT = Number(process.env.PORT || 3001);

// Esta es la tabla de rutas de la API: método + URL => controlador.
const routes = {
  ...authRoutes,
  ...profileRoutes,
};

export function createApiServer({ database = openDatabase() } = {}) {
  return createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");

    if (request.method === "GET" && url.pathname === "/api/health") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    // Busca qué controlador corresponde al método y a la dirección solicitada.
    const routeKey = `${request.method} ${url.pathname}`;
    const controller = routes[routeKey];
    if (!controller) {
      sendJson(response, 404, { error: "Ruta no encontrada." });
      return;
    }

    try {
      // Las rutas POST reciben datos JSON enviados por el frontend.
      request.body = request.method === "POST" ? await readJsonBody(request) : {};

      // El controlador recibe lo necesario para responder y consultar SQLite.
      controller({ request, response, database });
    } catch (error) {
      sendError(response, error);
    }
  });
}

// Ejecuta el servidor solo si este archivo se inició directamente con Node.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createApiServer();
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Sudoku API en http://localhost:${PORT}`);
  });
}
