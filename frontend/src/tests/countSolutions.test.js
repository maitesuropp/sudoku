import { expect, it } from "vitest";
import { countSolutions } from "../logic/countSolutions";
import { generateSolvedBoard } from "../logic/generateBoard";

it("cuenta una solución para un tablero completo válido", () => {
  const board = generateSolvedBoard();

  expect(countSolutions(board)).toBe(1);
});

it("devuelve cero para un tablero con repetidos", () => {
  const board = Array(81).fill("");
  board[0] = "5";
  board[1] = "5";

  expect(countSolutions(board)).toBe(0);
});