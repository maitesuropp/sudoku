'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  DIFFICULTIES,
  generateSolved,
  countSolutions,
  solveBoard,
  findConflicts,
  isValidSolution,
  stringToGrid,
  gridToString,
  generatePuzzle
} = require('../src/sudoku');

function isCompleteGrid(grid) {
  if (!Array.isArray(grid) || grid.length !== 9) return false;
  for (const row of grid) {
    if (!Array.isArray(row) || row.length !== 9) return false;
    for (const value of row) {
      if (!Number.isInteger(value) || value < 1 || value > 9) return false;
    }
  }
  return true;
}

test('generateSolved crea un tablero completo y válido', () => {
  const grid = generateSolved();

  assert.equal(grid.length, 9);
  assert.ok(grid.every((row) => row.length === 9));
  assert.ok(isCompleteGrid(grid), 'todas las celdas deben tener valores del 1 al 9');
  assert.equal(findConflicts(grid).size, 0, 'no debe haber conflictos');
  assert.ok(isValidSolution(grid));
});

test('el generador produce tableros distintos (aleatoriedad)', () => {
  const boards = new Set();
  for (let i = 0; i < 3; i++) {
    boards.add(gridToString(generateSolved()));
  }
  assert.ok(boards.size >= 2, 'tres generaciones no deberían ser idénticas');
});

test('countSolutions detecta múltiples soluciones y soluciones únicas', () => {
  const empty = Array.from({ length: 9 }, () => Array(9).fill(0));
  assert.equal(countSolutions(empty, 2), 2, 'un tablero vacío tiene muchas soluciones');

  const solved = generateSolved();
  assert.equal(countSolutions(solved, 2), 1, 'un tablero completo tiene una sola solución');
});

test('solveBoard resuelve un puzzle generado', () => {
  const { puzzle, solution } = generatePuzzle('medio');
  const solved = solveBoard(stringToGrid(puzzle));

  assert.ok(solved, 'debe encontrar solución');
  assert.equal(gridToString(solved), solution);
  assert.ok(isValidSolution(solved));
});

test('findConflicts detecta repeticiones en fila, columna y caja', () => {
  const grid = generateSolved();

  // Duplicamos un valor dentro de la misma fila.
  grid[0][1] = grid[0][0];
  const conflicts = findConflicts(grid);
  assert.ok(conflicts.has(0));
  assert.ok(conflicts.has(1));

  // Repetimos un valor en la misma columna.
  const grid2 = generateSolved();
  grid2[4][3] = grid2[0][3];
  const conflicts2 = findConflicts(grid2);
  assert.ok(conflicts2.has(4 * 9 + 3));
  assert.ok(conflicts2.has(0 * 9 + 3));
});

test('stringToGrid y gridToString son inversos', () => {
  const text = gridToString(generateSolved());
  assert.equal(text.length, 81);
  const grid = stringToGrid(text);
  assert.equal(gridToString(grid), text);
  assert.throws(() => stringToGrid('123'), /81 dígitos/);
});

for (const difficulty of Object.keys(DIFFICULTIES)) {
  test('generatePuzzle (' + difficulty + ') genera un puzzle válido y único', () => {
    const result = generatePuzzle(difficulty);

    assert.equal(result.puzzle.length, 81);
    assert.equal(result.solution.length, 81);
    assert.match(result.puzzle, /^[0-9]{81}$/);
    assert.match(result.solution, /^[0-9]{81}$/);

    const puzzleGrid = stringToGrid(result.puzzle);
    const solutionGrid = stringToGrid(result.solution);

    assert.ok(isValidSolution(solutionGrid), 'la solución debe ser válida');
    assert.ok(result.clues > 15 && result.clues < 60, 'cantidad de pistas razonable');
    assert.equal(countSolutions(puzzleGrid, 2), 1, 'la solución debe ser única');

    // Las pistas del puzzle coinciden con la solución.
    for (let i = 0; i < 81; i++) {
      if (result.puzzle[i] !== '0') {
        assert.equal(result.puzzle[i], result.solution[i]);
      }
    }

    assert.equal(result.clues, result.puzzle.split('').filter((value) => value !== '0').length);
  });
}
