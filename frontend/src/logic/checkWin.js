export function isPuzzleSolved(board, solution) {
  return (
    board.length === 81 &&
    board.every((value, index) => value === solution[index])
  );
}