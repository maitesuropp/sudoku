import { expect, it } from "vitest";
import { generateSolvedBoard } from "../logic/generateBoard.js";
import { hasConflict } from "../logic/validateMove";

it("genera un tablero completo sin conflictos", () => {
  const board = generateSolvedBoard();

  expect(board).toHaveLength(81);
  expect(board.every(Boolean)).toBe(true);

  for (let row = 0; row < 9; row++) {
    for (let column = 0; column < 9; column++) {
      const value = board[row * 9 + column];
      expect(hasConflict(board, row, column, value)).toBe(false);
    }
  }
});