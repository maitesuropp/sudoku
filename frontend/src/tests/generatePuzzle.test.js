import { expect, it } from "vitest";
import { countSolutions } from "../logic/countSolutions";
import { generatePuzzle } from "../logic/generatePuzzle";

it("genera un puzzle incompleto con una única solución", () => {
  const { puzzle, solution } = generatePuzzle(40);

  expect(puzzle).toHaveLength(81);
  expect(solution).toHaveLength(81);
  expect(puzzle.some((cell) => cell === "")).toBe(true);
  expect(solution.every(Boolean)).toBe(true);
  expect(countSolutions(puzzle, 2)).toBe(1);
});