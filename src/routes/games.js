'use strict';

const express = require('express');
const { badRequest, notFound, conflict } = require('../errors');
const { requireAuth } = require('../auth');
const { DIFFICULTIES, generatePuzzle } = require('../sudoku');
const { calculatePoints } = require('../scoring');

const HINTS_PER_GAME = 3;

module.exports = function gameRoutes(db) {
  const router = express.Router();
  router.use(requireAuth(db));

  function loadGame(userId, rawId) {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) throw notFound('Partida no encontrada');

    const game = db
      .prepare('SELECT * FROM games WHERE id = ? AND user_id = ?')
      .get(id, userId);

    if (!game) throw notFound('Partida no encontrada');
    return game;
  }

  function gameSummary(game) {
    return {
      id: Number(game.id),
      difficulty: game.difficulty,
      completed: Number(game.completed) === 1,
      autoSolved: Number(game.auto_solved) === 1,
      points: game.points,
      elapsedSeconds: game.elapsed_seconds,
      mistakes: game.mistakes,
      hintsUsed: game.hints_used,
      startedAt: game.started_at,
      completedAt: game.completed_at
    };
  }

  // Crea una partida nueva con un tablero aleatorio y solución única.
  router.post('/', (req, res, next) => {
    const difficulty = String(req.body?.difficulty ?? 'medio').trim().toLowerCase();
    if (!DIFFICULTIES[difficulty]) {
      return next(badRequest('Dificultad inválida'));
    }

    const { puzzle, solution } = generatePuzzle(difficulty);
    const startedAt = new Date().toISOString();

    const result = db
      .prepare(
        `INSERT INTO games (user_id, difficulty, puzzle, solution, board, started_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(req.user.id, difficulty, puzzle, solution, puzzle, startedAt);

    res.status(201).json({
      game: {
        id: Number(result.lastInsertRowid),
        difficulty,
        puzzle,
        startedAt,
        mistakes: 0,
        hintsUsed: 0,
        hintsLeft: HINTS_PER_GAME
      }
    });
  });

  // Registra una jugada y comprueba si el número es correcto (el servidor manda).
  router.post('/:id/move', (req, res, next) => {
    const game = loadGame(req.user.id, req.params.id);
    if (Number(game.completed) === 1) {
      return next(conflict('La partida ya ha terminado'));
    }

    const row = Number(req.body?.row);
    const col = Number(req.body?.col);
    const value = Number(req.body?.value);

    if (!Number.isInteger(row) || row < 0 || row > 8 || !Number.isInteger(col) || col < 0 || col > 8) {
      return next(badRequest('Posición inválida'));
    }
    if (!Number.isInteger(value) || value < 0 || value > 9) {
      return next(badRequest('Valor inválido'));
    }

    const index = row * 9 + col;
    if (game.puzzle[index] !== '0') {
      return next(badRequest('Esa celda viene fijada en el tablero'));
    }

    const board = game.board.split('');
    let mistakes = Number(game.mistakes);
    let correct = null;

    if (value === 0) {
      board[index] = '0';
    } else {
      correct = String(value) === game.solution[index];
      if (!correct) mistakes += 1;
      board[index] = String(value);
    }

    db.prepare('UPDATE games SET board = ?, mistakes = ? WHERE id = ?')
      .run(board.join(''), mistakes, game.id);

    res.json({ correct, mistakes, value });
  });

  // Da una pista (rellena una celda con el valor correcto).
  router.post('/:id/hint', (req, res, next) => {
    const game = loadGame(req.user.id, req.params.id);
    if (Number(game.completed) === 1) {
      return next(conflict('La partida ya ha terminado'));
    }
    if (Number(game.hints_used) >= HINTS_PER_GAME) {
      return next(badRequest('No te quedan pistas en esta partida'));
    }

    const board = game.board.split('');

    const candidate = (index) =>
      game.puzzle[index] === '0' && board[index] !== game.solution[index];

    let target = -1;
    const wantedRow = Number(req.body?.row);
    const wantedCol = Number(req.body?.col);
    if (Number.isInteger(wantedRow) && Number.isInteger(wantedCol) &&
        wantedRow >= 0 && wantedRow <= 8 && wantedCol >= 0 && wantedCol <= 8) {
      const index = wantedRow * 9 + wantedCol;
      if (candidate(index)) target = index;
    }

    if (target === -1) {
      const candidates = [];
      for (let i = 0; i < 81; i++) {
        if (candidate(i)) candidates.push(i);
      }
      if (candidates.length === 0) {
        return next(conflict('No quedan celdas por completar'));
      }
      target = candidates[Math.floor(Math.random() * candidates.length)];
    }

    board[target] = game.solution[target];
    const hintsUsed = Number(game.hints_used) + 1;

    db.prepare('UPDATE games SET board = ?, hints_used = ? WHERE id = ?')
      .run(board.join(''), hintsUsed, game.id);

    res.json({
      row: Math.floor(target / 9),
      col: target % 9,
      value: Number(game.solution[target]),
      hintsUsed,
      hintsLeft: HINTS_PER_GAME - hintsUsed,
      mistakes: Number(game.mistakes)
    });
  });

  // Resolución automática: completa el tablero, pero no otorga puntos.
  router.post('/:id/solve', (req, res, next) => {
    const game = loadGame(req.user.id, req.params.id);
    if (Number(game.completed) === 1) {
      return next(conflict('La partida ya ha terminado'));
    }

    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - Date.parse(game.started_at)) / 1000)
    );

    db.prepare(
      `UPDATE games
       SET board = ?, completed = 1, auto_solved = 1, points = 0,
           elapsed_seconds = ?, completed_at = ?
       WHERE id = ?`
    ).run(game.solution, elapsedSeconds, new Date().toISOString(), game.id);

    res.json({
      autoSolved: true,
      solution: game.solution,
      elapsedSeconds,
      points: 0
    });
  });

  // Valida el tablero y otorga los puntos de la partida.
  router.post('/:id/finish', (req, res, next) => {
    const game = loadGame(req.user.id, req.params.id);
    if (Number(game.completed) === 1) {
      return next(conflict('La partida ya ha terminado'));
    }
    if (game.board !== game.solution) {
      return next(conflict('El tablero todavía no está resuelto correctamente'));
    }

    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - Date.parse(game.started_at)) / 1000)
    );

    const breakdown = calculatePoints({
      difficulty: game.difficulty,
      elapsedSeconds,
      mistakes: Number(game.mistakes),
      hintsUsed: Number(game.hints_used)
    });

    db.prepare(
      `UPDATE games
       SET completed = 1, points = ?, elapsed_seconds = ?, completed_at = ?
       WHERE id = ?`
    ).run(breakdown.total, elapsedSeconds, new Date().toISOString(), game.id);

    const totals = db
      .prepare('SELECT COALESCE(SUM(points), 0) AS total FROM games WHERE user_id = ? AND completed = 1')
      .get(req.user.id);

    res.json({
      points: breakdown.total,
      breakdown,
      elapsedSeconds,
      mistakes: Number(game.mistakes),
      hintsUsed: Number(game.hints_used),
      totalPoints: Number(totals.total)
    });
  });

  // Historial de partidas del usuario autenticado.
  router.get('/', (req, res) => {
    const games = db
      .prepare(
        `SELECT * FROM games WHERE user_id = ? ORDER BY id DESC LIMIT 50`
      )
      .all(req.user.id);

    res.json({ games: games.map(gameSummary) });
  });

  return router;
};
