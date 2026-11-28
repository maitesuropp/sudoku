import { useEffect, useRef, useState } from "react";
import { calculateScore } from "../logic/calculateScore";
import { hasConflict } from "../logic/validateMove";
import { generatePuzzle } from "../logic/generatePuzzle";
import { isPuzzleSolved } from "../logic/checkWin";

const DIFFICULTIES = {
  easy: { label: "Fácil", removals: 30 },
  medium: { label: "Media", removals: 40 },
  hard: { label: "Difícil", removals: 50 },
};

const EMPTY_STATS = {
  wins: 0,
  totalPoints: 0,
  bestTime: null,
};

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function SudokuBoard({ user = null }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [game, setGame] = useState(() => generatePuzzle(DIFFICULTIES.easy.removals));
  const [cells, setCells] = useState(() => [...game.puzzle]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [assisted, setAssisted] = useState(false);
  const [stats, setStats] = useState(() => user?.stats ? { ...user.stats } : { ...EMPTY_STATS });
  const [earnedPoints, setEarnedPoints] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const awardedRef = useRef(false);

  const isSolved = isPuzzleSolved(cells, game.solution);

  useEffect(() => {
    if (isSolved) return undefined;

    const intervalId = window.setInterval(() => {
      setElapsedSeconds((seconds) => seconds + 1);
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [game, isSolved]);

  useEffect(() => {
    if (!isSolved || awardedRef.current) return;

    awardedRef.current = true;
    const points = calculateScore(elapsedSeconds, difficulty, assisted);

    setEarnedPoints(points);
    setStats((previous) => ({
      wins: previous.wins + 1,
      totalPoints: previous.totalPoints + points,
      bestTime:
        !assisted && (previous.bestTime === null || elapsedSeconds < previous.bestTime)
          ? elapsedSeconds
          : previous.bestTime,
    }));
    if (user && !assisted) {
      fetch("/api/profile/wins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ points, seconds: elapsedSeconds, assisted }),
      }).then((response) => response.ok ? response.json() : null)
        .then((result) => { if (result?.stats) setStats(result.stats); })
        .catch(() => {});
    }
  }, [isSolved, elapsedSeconds, difficulty, assisted, user]);

  function handleChange(index, value) {
    if (game.puzzle[index] !== "" || isSolved) return;

    const digit = value.replace(/[^1-9]/g, "").slice(-1);
    setCells((current) => current.map((cell, cellIndex) =>
      cellIndex === index ? digit : cell
    ));
  }

  function startNewGame(selectedDifficulty = difficulty) {
    const newGame = generatePuzzle(DIFFICULTIES[selectedDifficulty].removals);
    setDifficulty(selectedDifficulty);
    awardedRef.current = false;
    setGame(newGame);
    setCells([...newGame.puzzle]);
    setElapsedSeconds(0);
    setAssisted(false);
    setEarnedPoints(null);
  }

  function solveGame() {
    if (isSolved) return;
    setAssisted(true);
    setCells([...game.solution]);
  }

  const achievements = [
    { label: "Primera victoria", unlocked: stats.wins >= 1 },
    { label: "Cinco partidas", unlocked: stats.wins >= 5 },
    { label: "Mil puntos", unlocked: stats.totalPoints >= 1000 },
  ];

  return (
    <section className="game-card" aria-label="Partida de Sudoku">
      <div className="game-toolbar">
        <label className="difficulty-control" htmlFor="difficulty">
          <span>Dificultad</span>
          <select
            id="difficulty"
            value={difficulty}
            onChange={(event) => startNewGame(event.target.value)}
          >
            {Object.entries(DIFFICULTIES).map(([key, item]) => (
              <option key={key} value={key}>{item.label}</option>
            ))}
          </select>
        </label>

        <button className="button button-primary" type="button" onClick={startNewGame}>
          Nueva partida
        </button>
        <button
          className="button button-secondary"
          type="button"
          onClick={solveGame}
          disabled={isSolved}
        >
          Resolver
        </button>
      </div>

      <div className="game-layout">
        <div className="board-column">
          <div className="sudoku-board" role="grid" aria-label="Tablero de Sudoku">
            {cells.map((value, index) => {
              const row = Math.floor(index / 9);
              const column = index % 9;
              const given = game.puzzle[index] !== "";
              const conflict = value !== "" && hasConflict(cells, row, column, value);
              const invalid = conflict;
              const selectedRow = selectedIndex === null ? -1 : Math.floor(selectedIndex / 9);
              const selectedColumn = selectedIndex === null ? -1 : selectedIndex % 9;
              const selectedValue = selectedIndex === null ? "" : cells[selectedIndex];
              const sameBox = selectedIndex !== null && Math.floor(row / 3) === Math.floor(selectedRow / 3) && Math.floor(column / 3) === Math.floor(selectedColumn / 3);
              const isPeer = selectedIndex !== null && (row === selectedRow || column === selectedColumn || sameBox);
              const classes = [
                "sudoku-cell",
                column % 3 === 2 && column !== 8 ? "box-right" : "",
                row % 3 === 2 && row !== 8 ? "box-bottom" : "",
                given ? "given" : "",
                invalid ? "invalid" : "",
                isPeer ? "peer" : "",
                selectedValue !== "" && value === selectedValue ? "same-number" : "",
                selectedIndex === index ? "selected" : "",
              ].filter(Boolean).join(" ");

              return (
                <input
                  key={index}
                  className={classes}
                  aria-label={`Fila ${row + 1}, columna ${column + 1}`}
                  aria-invalid={invalid}
                  aria-readonly={given}
                  inputMode="numeric"
                  maxLength={1}
                  value={value}
                  onFocus={() => setSelectedIndex(index)}
                  onClick={() => setSelectedIndex(index)}
                  readOnly={given || isSolved}
                  onChange={(event) => handleChange(index, event.target.value)}
                />
              );
            })}
          </div>
        </div>

        <aside className="game-sidebar" aria-label={user ? "Estadísticas de cuenta" : "Estadísticas temporales de invitada"}>
          <div className="stat-card timer-card">
            <span className="stat-label">Tiempo</span>
            <strong className="timer-value">{formatTime(elapsedSeconds)}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">{user ? "Puntos totales" : "Puntos de esta sesión"}</span>
            <strong>{stats.totalPoints.toLocaleString("es-AR")}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">{user ? "Partidas ganadas" : "Victorias de esta sesión"}</span>
            <strong>{stats.wins}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">{user ? "Mejor tiempo" : "Mejor tiempo de esta sesión"}</span>
            <strong>{stats.bestTime === null ? "—" : formatTime(stats.bestTime)}</strong>
          </div>

          <div className="achievement-card">
            <h2>{user ? "Logros" : "Logros de esta sesión"}</h2>
            <ul>
              {achievements.map((achievement) => (
                <li
                  key={achievement.label}
                  className={achievement.unlocked ? "achievement unlocked" : "achievement"}
                >
                  <span aria-hidden="true">{achievement.unlocked ? "✓" : "○"}</span>
                  {achievement.label}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {isSolved && (
        <p className="win-message" role="status">
          {assisted
            ? "Tablero resuelto. La solución automática no suma puntos."
            : `¡Sudoku resuelto! Sumaste ${earnedPoints ?? 0} puntos.`}
        </p>
      )}
    </section>
  );
}
