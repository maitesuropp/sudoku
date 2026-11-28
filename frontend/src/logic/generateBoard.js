import { hasConflict } from "./validateMove.js";

function shuffle(numbers) {
  const shuffled = [...numbers];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[i],
    ];
  }

  return shuffled;
}

export function generateSolvedBoard() {
  const board = Array(81).fill("");

  function fillNextCell() {
    const index = board.findIndex((cell) => cell === "");

    if (index === -1) return true;

    const row = Math.floor(index / 9);
    const column = index % 9;
    const numbers = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);

    for (const number of numbers) {
      const value = String(number);

      if (hasConflict(board, row, column, value)) continue;

      board[index] = value;

      if (fillNextCell()) return true;

      // Si este camino no funciona, borra el número e intenta otro
      board[index] = "";
    }

    return false;
  }

  if (!fillNextCell()) {
    throw new Error("No se pudo generar un tablero.");
  }

  return board;
}
