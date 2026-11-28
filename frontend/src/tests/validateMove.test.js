import { describe, expect, it } from "vitest";
import { hasConflict } from "../logic/validateMove";

const cellIndex = (row, column) => row * 9 + column;

describe("hasConflict", () => {
  it("detecta un número repetido en la fila", () => {
    const board = Array(81).fill("");
    board[cellIndex(0, 1)] = "5";

    expect(hasConflict(board, 0, 0, "5")).toBe(true);
  });

  it("detecta un número repetido en la columna", () => {
    const board = Array(81).fill("");
    board[cellIndex(1, 0)] = "5";

    expect(hasConflict(board, 0, 0, "5")).toBe(true);
  });

  it("detecta un número repetido en el bloque 3×3", () => {
    const board = Array(81).fill("");
    board[cellIndex(1, 1)] = "5";

    expect(hasConflict(board, 0, 0, "5")).toBe(true);
  });

  it("no marca un número en otro bloque", () => {
    const board = Array(81).fill("");
    board[cellIndex(3, 3)] = "5";

    expect(hasConflict(board, 0, 0, "5")).toBe(false);
  });
});