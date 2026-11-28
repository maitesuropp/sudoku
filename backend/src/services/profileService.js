// Actualiza las estadísticas después de una victoria.
export function recordWin(database, userId, points, seconds) {
  // UPDATE cambia la fila del usuario. CASE conserva el menor tiempo registrado.
  database.prepare(`
    UPDATE users
    SET wins = wins + 1,
        total_points = total_points + ?,
        best_time = CASE
          WHEN best_time IS NULL OR best_time > ? THEN ?
          ELSE best_time
        END
    WHERE id = ?
  `).run(points, seconds, seconds, userId);

  // Después del UPDATE hacemos SELECT para devolver los valores actuales.
  return database
    .prepare("SELECT wins, total_points, best_time FROM users WHERE id = ?")
    .get(userId);
}
