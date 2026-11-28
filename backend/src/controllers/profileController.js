import { findUserBySession } from "../services/authService.js";
import { recordWin } from "../services/profileService.js";
import { sendJson } from "../utils/http.js";

export function saveWin({ request, response, database }) {
  const user = findUserBySession(database, request.headers.cookie);
  if (!user) {
    sendJson(response, 401, { error: "Iniciá sesión para acceder a este recurso." });
    return;
  }

  const points = Number(request.body.points);
  const seconds = Number(request.body.seconds);
  if (
    request.body.assisted ||
    !Number.isInteger(points) || points < 0 || points > 5000 ||
    !Number.isInteger(seconds) || seconds < 0 || seconds > 86_400
  ) {
    sendJson(response, 400, { error: "Los datos de la partida no son válidos." });
    return;
  }

  const stats = recordWin(database, user.id, points, seconds);
  sendJson(response, 200, {
    stats: {
      wins: stats.wins,
      totalPoints: stats.total_points,
      bestTime: stats.best_time,
    },
  });
}
