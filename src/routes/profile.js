'use strict';

const express = require('express');
const { requireAuth } = require('../auth');
const { DIFFICULTIES } = require('../sudoku');

const ACHIEVEMENTS = [
  {
    id: 'first_win',
    icon: '🏅',
    name: 'Primera victoria',
    description: 'Gana tu primera partida'
  },
  {
    id: 'wins_10',
    icon: '🔥',
    name: 'Constancia',
    description: 'Gana 10 partidas'
  },
  {
    id: 'wins_50',
    icon: '👑',
    name: 'Maestro del sudoku',
    description: 'Gana 50 partidas'
  },
  {
    id: 'perfect',
    icon: '✨',
    name: 'Impecable',
    description: 'Gana una partida sin errores ni pistas'
  },
  {
    id: 'speed',
    icon: '⚡',
    name: 'Contrarreloj',
    description: 'Gana una partida en menos de 3 minutos'
  },
  {
    id: 'explorer',
    icon: '🧭',
    name: 'Todas las dificultades',
    description: 'Gana al menos una partida en cada dificultad'
  },
  {
    id: 'points_1000',
    icon: '💎',
    name: 'Coleccionista',
    description: 'Acumula 1000 puntos'
  },
  {
    id: 'points_5000',
    icon: '🏆',
    name: 'Leyenda',
    description: 'Acumula 5000 puntos'
  }
];

module.exports = function profileRoutes(db) {
  const router = express.Router();
  router.use(requireAuth(db));

  router.get('/', (req, res) => {
    const rows = db
      .prepare('SELECT * FROM games WHERE user_id = ? ORDER BY id DESC')
      .all(req.user.id);

    const games = rows.map((game) => ({
      id: Number(game.id),
      difficulty: game.difficulty,
      elapsedSeconds: Number(game.elapsed_seconds),
      mistakes: Number(game.mistakes),
      hintsUsed: Number(game.hints_used),
      completed: Number(game.completed) === 1,
      autoSolved: Number(game.auto_solved) === 1,
      points: Number(game.points),
      startedAt: game.started_at,
      completedAt: game.completed_at
    }));

    const wins = games.filter((game) => game.completed && !game.autoSolved);
    const autoSolved = games.filter((game) => game.completed && game.autoSolved).length;
    const totalPoints = games.reduce(
      (sum, game) => sum + (game.completed ? game.points : 0),
      0
    );
    const perfectGames = wins.filter(
      (game) => game.mistakes === 0 && game.hintsUsed === 0
    ).length;

    let bestScore = 0;
    let bestTime = null;
    for (const game of wins) {
      bestScore = Math.max(bestScore, game.points);
      if (bestTime === null || game.elapsedSeconds < bestTime) {
        bestTime = game.elapsedSeconds;
      }
    }

    const byDifficulty = {};
    for (const [key, config] of Object.entries(DIFFICULTIES)) {
      byDifficulty[key] = {
        difficulty: key,
        label: config.label,
        played: 0,
        wins: 0,
        bestScore: 0,
        bestTime: null,
        totalPoints: 0
      };
    }

    for (const game of games) {
      const bucket = byDifficulty[game.difficulty];
      if (!bucket) continue;

      bucket.played += 1;
      if (game.completed) bucket.totalPoints += game.points;

      if (game.completed && !game.autoSolved) {
        bucket.wins += 1;
        bucket.bestScore = Math.max(bucket.bestScore, game.points);
        if (bucket.bestTime === null || game.elapsedSeconds < bucket.bestTime) {
          bucket.bestTime = game.elapsedSeconds;
        }
      }
    }

    const unlocked = {
      first_win: wins.length >= 1,
      wins_10: wins.length >= 10,
      wins_50: wins.length >= 50,
      perfect: perfectGames >= 1,
      speed: wins.some((game) => game.elapsedSeconds <= 180),
      explorer: Object.values(byDifficulty).every((bucket) => bucket.wins > 0),
      points_1000: totalPoints >= 1000,
      points_5000: totalPoints >= 5000
    };

    res.json({
      user: req.user,
      stats: {
        played: games.length,
        wins: wins.length,
        autoSolved,
        totalPoints,
        bestScore,
        bestTime,
        perfectGames,
        byDifficulty
      },
      achievements: ACHIEVEMENTS.map((achievement) => ({
        ...achievement,
        unlocked: Boolean(unlocked[achievement.id])
      })),
      history: games.slice(0, 20)
    });
  });

  return router;
};
