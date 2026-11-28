import { countSolutions } from "./countSolutions.js";
import { generateSolvedBoard } from "./generateBoard.js";

function shuffle(values) {
  const shuffled = [...values];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[i],
    ];
  }

  return shuffled;
}

export function generatePuzzle(cellsToRemove = 40) { //maximo 40 celdas a remover
  const solution = generateSolvedBoard();
  const puzzle = [...solution];

  const positions = shuffle(Array.from({ length: 81 }, (_, index) => index));
  let removed = 0;

  for (const index of positions) {
    if (removed >= cellsToRemove) break;

    const originalValue = puzzle[index];
    puzzle[index] = "";

    if (countSolutions(puzzle, 2) === 1) {
      removed++;
    } else {
      // Si quitar esta pista permite más de una solución, la restaura
      puzzle[index] = originalValue;
    }
  }

  return { puzzle, solution };
}
