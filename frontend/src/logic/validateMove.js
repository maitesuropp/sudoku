export function hasDuplicateInRow(board, row, column, value) {
  return board.some( //arreglo de 81 celdas
    (cell, index) =>
      Math.floor(index / 9) === row &&
      index % 9 !== column &&
      cell === value
  );
}