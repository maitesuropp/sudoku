import { expect, it } from "vitest";
import { isPuzzleSolved } from "../logic/checkWin";

it("reconoce un tablero completo correcto", () => {
  const solution = Array.from({ length: 81 }, (_, index) =>
    String((index % 9) + 1)
  );

  expect(isPuzzleSolved(solution, solution)).toBe(true);
});

it("no reconoce un tablero incompleto como resuelto", () => {
  const solution = Array.from({ length: 81 }, () =>
    "1"
  );
  const incompleteBoard = [...solution];
  incompleteBoard[0] = "";

  expect(isPuzzleSolved(incompleteBoard, solution)).toBe(false);
});