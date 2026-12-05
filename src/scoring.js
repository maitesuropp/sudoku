'use strict';

const BASE_POINTS = {
  facil: 100,
  medio: 200,
  dificil: 300,
  experto: 400
};

// Tiempo de referencia (15 minutos): a partir de aquí no hay bonus por rapidez.
const TIME_REFERENCE_SECONDS = 900;
const MISTAKE_PENALTY = 10;
const HINT_PENALTY = 15;

/**
 * Calcula los puntos de una partida ganada.
 * puntos = base + bonus de tiempo - (errores * 10) - (pistas * 15), mínimo 0.
 */
function calculatePoints({ difficulty, elapsedSeconds, mistakes = 0, hintsUsed = 0 }) {
  const base = BASE_POINTS[difficulty];
  if (!base) throw new Error('Dificultad inválida: ' + difficulty);

  const seconds = Math.max(0, Number(elapsedSeconds) || 0);
  const timeBonus = Math.max(0, Math.round(base * (1 - seconds / TIME_REFERENCE_SECONDS)));
  const penalty =
    Math.max(0, Math.round(mistakes)) * MISTAKE_PENALTY +
    Math.max(0, Math.round(hintsUsed)) * HINT_PENALTY;

  return {
    base,
    timeBonus,
    penalty,
    total: Math.max(0, base + timeBonus - penalty),
    elapsedSeconds: seconds
  };
}

module.exports = {
  BASE_POINTS,
  TIME_REFERENCE_SECONDS,
  MISTAKE_PENALTY,
  HINT_PENALTY,
  calculatePoints
};
