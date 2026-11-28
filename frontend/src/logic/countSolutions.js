import { hasConflict } from "./validateMove.js";

export function countSolutions(board, limit = 2) {
  const workingBoard = [...board];

  // Un tablero que ya tiene conflictos no tiene soluciones válidas
  for (let index = 0; index < 81; index++) {
    if (workingBoard[index] === "") continue;

    const row = Math.floor(index / 9);
    const column = index % 9;

    if (hasConflict(workingBoard, row, column, workingBoard[index])) {
      return 0;
    }
  }

  let solutions = 0;

  function search() {
    if (solutions >= limit) return;

    const index = workingBoard.findIndex((cell) => cell === "");

    if (index === -1) {
      solutions++;
      return;
    }

    const row = Math.floor(index / 9);
    const column = index % 9;

    for (let number = 1; number <= 9; number++) {
      const value = String(number);

      if (hasConflict(workingBoard, row, column, value)) continue;

      workingBoard[index] = value;
      search();
      workingBoard[index] = "";

      if (solutions >= limit) return;
    }
  }

  search();
  return solutions;
}
