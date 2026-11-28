export function hasConflict(board, row, column, value) {
  if (value === "") return false;

  for (let index = 0; index < 81; index++) {
    // No comparar la casilla consigo misma
    if (index === row * 9 + column) continue;

    // Si la casilla tiene otro número, seguir revisando
    if (board[index] !== value) continue;

    // Convertir la posición de la lista en fila y columna
    const otherRow = Math.floor(index / 9);
    const otherColumn = index % 9;

    const sameRow = otherRow === row;
    const sameColumn = otherColumn === column;

    // Comprueba si ambas casillas están en el mismo bloque de 3×3
    const sameBox =
      Math.floor(otherRow / 3) === Math.floor(row / 3) &&
      Math.floor(otherColumn / 3) === Math.floor(column / 3);

    if (sameRow || sameColumn || sameBox) {
      return true;
    }
  }

  return false;
}