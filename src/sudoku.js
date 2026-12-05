'use strict';

/**
 * Lógica del sudoku: generación aleatoria, conteo de soluciones,
 * validación de conflictos y resolución automática.
 *
 * Todas las funciones trabajan con matrices 9x9 de números (0 = vacío).
 */

const SIZE = 9;
const FULL_MASK = 0x1ff; // 9 bits (1..9)

const DIFFICULTIES = {
  facil: { label: 'Fácil', remove: 40 },
  medio: { label: 'Medio', remove: 48 },
  dificil: { label: 'Difícil', remove: 54 },
  experto: { label: 'Experto', remove: 58 }
};

function boxIndex(r, c) {
  return ((r / 3) | 0) * 3 + ((c / 3) | 0);
}

function popcount(x) {
  let n = 0;
  while (x) {
    x &= x - 1;
    n++;
  }
  return n;
}

function shuffle(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = values[i];
    values[i] = values[j];
    values[j] = tmp;
  }
  return values;
}

function emptyGrid() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

/** Genera un tablero completo y válido usando backtracking aleatorio. */
function generateSolved() {
  const grid = emptyGrid();
  const rows = new Array(SIZE).fill(0);
  const cols = new Array(SIZE).fill(0);
  const boxes = new Array(SIZE).fill(0);

  function fill(pos) {
    if (pos === 81) return true;

    const r = (pos / SIZE) | 0;
    const c = pos % SIZE;
    const b = boxIndex(r, c);
    const mask = FULL_MASK & ~(rows[r] | cols[c] | boxes[b]);

    const digits = [];
    for (let v = 1; v <= 9; v++) {
      if (mask & (1 << (v - 1))) digits.push(v);
    }
    shuffle(digits);

    for (const v of digits) {
      const bit = 1 << (v - 1);
      grid[r][c] = v;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;

      if (fill(pos + 1)) return true;

      grid[r][c] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  }

  fill(0);
  return grid;
}

/**
 * Cuenta las soluciones de un tablero hasta un límite.
 * Devuelve 0, 1 o `limit` (útil para comprobar unicidad con limit = 2).
 */
function countSolutions(grid, limit = 2) {
  const g = grid.map((row) => row.slice());
  const rows = new Array(SIZE).fill(0);
  const cols = new Array(SIZE).fill(0);
  const boxes = new Array(SIZE).fill(0);
  const empties = [];

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = g[r][c];
      if (!v) {
        empties.push([r, c]);
        continue;
      }
      const bit = 1 << (v - 1);
      const b = boxIndex(r, c);
      if ((rows[r] | cols[c] | boxes[b]) & bit) return 0;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
    }
  }

  let count = 0;

  function backtrack() {
    if (count >= limit) return;

    // Celda vacía con menos candidatos (MRV) para acelerar la búsqueda.
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let i = 0; i < empties.length; i++) {
      const r = empties[i][0];
      const c = empties[i][1];
      if (g[r][c]) continue;

      const mask = FULL_MASK & ~(rows[r] | cols[c] | boxes[boxIndex(r, c)]);
      if (mask === 0) return;

      const n = popcount(mask);
      if (n < bestCount) {
        bestCount = n;
        best = i;
        bestMask = mask;
        if (n === 1) break;
      }
    }

    if (best === -1) {
      count++;
      return;
    }

    const [r, c] = empties[best];
    const b = boxIndex(r, c);

    let mask = bestMask;
    while (mask) {
      const bit = mask & -mask;
      mask ^= bit;
      const v = Math.log2(bit) + 1;

      g[r][c] = v;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;

      backtrack();

      g[r][c] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;

      if (count >= limit) return;
    }
  }

  backtrack();
  return count;
}

/** Resuelve un tablero. Devuelve la matriz resuelta o null si no tiene solución. */
function solveBoard(grid) {
  const g = grid.map((row) => row.slice());
  const rows = new Array(SIZE).fill(0);
  const cols = new Array(SIZE).fill(0);
  const boxes = new Array(SIZE).fill(0);
  const empties = [];

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = g[r][c];
      if (!v) {
        empties.push([r, c]);
        continue;
      }
      const bit = 1 << (v - 1);
      const b = boxIndex(r, c);
      if ((rows[r] | cols[c] | boxes[b]) & bit) return null;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
    }
  }

  function backtrack() {
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let i = 0; i < empties.length; i++) {
      const r = empties[i][0];
      const c = empties[i][1];
      if (g[r][c]) continue;

      const mask = FULL_MASK & ~(rows[r] | cols[c] | boxes[boxIndex(r, c)]);
      if (mask === 0) return false;

      const n = popcount(mask);
      if (n < bestCount) {
        bestCount = n;
        best = i;
        bestMask = mask;
        if (n === 1) break;
      }
    }

    if (best === -1) return true;

    const [r, c] = empties[best];
    const b = boxIndex(r, c);

    let mask = bestMask;
    while (mask) {
      const bit = mask & -mask;
      mask ^= bit;
      const v = Math.log2(bit) + 1;

      g[r][c] = v;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;

      if (backtrack()) return true;

      g[r][c] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  }

  return backtrack() ? g : null;
}

/**
 * Devuelve el conjunto de índices (r * 9 + c) que se repiten
 * en su fila, columna o caja de 3x3.
 */
function findConflicts(grid) {
  const conflicts = new Set();

  function check(cells) {
    const seen = new Map();
    for (const [r, c] of cells) {
      const v = grid[r][c];
      if (!v) continue;
      if (!seen.has(v)) seen.set(v, []);
      seen.get(v).push([r, c]);
    }
    for (const group of seen.values()) {
      if (group.length > 1) {
        for (const [r, c] of group) conflicts.add(r * SIZE + c);
      }
    }
  }

  for (let r = 0; r < SIZE; r++) {
    const cells = [];
    for (let c = 0; c < SIZE; c++) cells.push([r, c]);
    check(cells);
  }
  for (let c = 0; c < SIZE; c++) {
    const cells = [];
    for (let r = 0; r < SIZE; r++) cells.push([r, c]);
    check(cells);
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const cells = [];
      for (let r = br * 3; r < br * 3 + 3; r++) {
        for (let c = bc * 3; c < bc * 3 + 3; c++) cells.push([r, c]);
      }
      check(cells);
    }
  }

  return conflicts;
}

/** Comprueba que un tablero completo sea una solución válida. */
function isValidSolution(grid) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] < 1 || grid[r][c] > 9) return false;
    }
  }
  return findConflicts(grid).size === 0;
}

function stringToGrid(text) {
  if (typeof text !== 'string' || text.length !== 81 || /[^0-9]/.test(text)) {
    throw new Error('El tablero debe ser una cadena de 81 dígitos');
  }
  return Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => Number(text[r * SIZE + c]))
  );
}

function gridToString(grid) {
  let text = '';
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) text += String(grid[r][c]);
  }
  return text;
}

/**
 * Genera un sudoku aleatorio con solución única.
 * Devuelve las cadenas de 81 caracteres del puzzle y de su solución.
 */
function generatePuzzle(difficulty) {
  const config = DIFFICULTIES[difficulty];
  if (!config) throw new Error('Dificultad inválida: ' + difficulty);

  const solution = generateSolved();
  const puzzle = solution.map((row) => row.slice());
  let removed = 0;

  // Quita parejas simétricas (posición i y 80 - i) si la solución sigue siendo única.
  const order = shuffle(Array.from({ length: 41 }, (_, i) => i));

  for (const i of order) {
    if (removed >= config.remove) break;

    const a = i;
    const b = 80 - i;
    if (a === b) continue;

    const ar = (a / SIZE) | 0;
    const ac = a % SIZE;
    const br = (b / SIZE) | 0;
    const bc = b % SIZE;

    if (puzzle[ar][ac] === 0 || puzzle[br][bc] === 0) continue;

    const va = puzzle[ar][ac];
    const vb = puzzle[br][bc];
    puzzle[ar][ac] = 0;
    puzzle[br][bc] = 0;

    if (countSolutions(puzzle, 2) === 1) {
      removed += 2;
    } else {
      puzzle[ar][ac] = va;
      puzzle[br][bc] = vb;
    }
  }

  const clues = puzzle.reduce(
    (total, row) => total + row.filter((v) => v !== 0).length,
    0
  );

  return {
    puzzle: gridToString(puzzle),
    solution: gridToString(solution),
    clues,
    removed
  };
}

module.exports = {
  SIZE,
  DIFFICULTIES,
  generateSolved,
  countSolutions,
  solveBoard,
  findConflicts,
  isValidSolution,
  stringToGrid,
  gridToString,
  generatePuzzle
};
