'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { calculatePoints, BASE_POINTS, TIME_REFERENCE_SECONDS } = require('../src/scoring');

test('sin tiempo ni penalizaciones se obtiene base + bonus completo', () => {
  const result = calculatePoints({
    difficulty: 'medio',
    elapsedSeconds: 0,
    mistakes: 0,
    hintsUsed: 0
  });

  assert.equal(result.base, BASE_POINTS.medio);
  assert.equal(result.timeBonus, BASE_POINTS.medio);
  assert.equal(result.penalty, 0);
  assert.equal(result.total, BASE_POINTS.medio * 2);
});

test('el bonus de tiempo disminuye al tardar más', () => {
  const fast = calculatePoints({ difficulty: 'facil', elapsedSeconds: 60 });
  const slow = calculatePoints({ difficulty: 'facil', elapsedSeconds: 600 });

  assert.ok(fast.timeBonus > slow.timeBonus);
  assert.ok(slow.timeBonus > 0);
});

test('pasado el tiempo de referencia no hay bonus', () => {
  const result = calculatePoints({
    difficulty: 'dificil',
    elapsedSeconds: TIME_REFERENCE_SECONDS + 120
  });

  assert.equal(result.timeBonus, 0);
  assert.equal(result.total, BASE_POINTS.dificil);
});

test('errores y pistas restan puntos', () => {
  const base = calculatePoints({ difficulty: 'medio', elapsedSeconds: 0 });
  const penalized = calculatePoints({
    difficulty: 'medio',
    elapsedSeconds: 0,
    mistakes: 3,
    hintsUsed: 2
  });

  assert.equal(penalized.penalty, 3 * 10 + 2 * 15);
  assert.equal(penalized.total, base.total - penalized.penalty);
});

test('los puntos nunca son negativos', () => {
  const result = calculatePoints({
    difficulty: 'facil',
    elapsedSeconds: TIME_REFERENCE_SECONDS,
    mistakes: 500,
    hintsUsed: 500
  });
  assert.equal(result.total, 0);
});

test('los valores negativos o inválidos se sanean', () => {
  const result = calculatePoints({
    difficulty: 'facil',
    elapsedSeconds: -50,
    mistakes: -3,
    hintsUsed: -2
  });
  assert.equal(result.elapsedSeconds, 0);
  assert.equal(result.penalty, 0);
});

test('una dificultad desconocida lanza un error', () => {
  assert.throws(
    () => calculatePoints({ difficulty: 'imposible', elapsedSeconds: 10 }),
    /Dificultad inválida/
  );
});
