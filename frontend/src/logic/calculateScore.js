export function calculateScore(elapsedSeconds, difficulty, assisted = false) {
  if (assisted) return 0;

  const basePoints = {
    easy: 1000,
    medium: 1500,
    hard: 2000,
  };

  const elapsed = Math.max(0, Math.floor(Number(elapsedSeconds) || 0));
  const base = basePoints[difficulty] ?? basePoints.easy;

  return Math.max(100, base - elapsed * 3);
}
