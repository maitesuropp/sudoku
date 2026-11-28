import { expect, it } from "vitest";
import { calculateScore } from "../logic/calculateScore";

it("otorga más puntos por terminar rápido y en dificultad alta", () => {
  expect(calculateScore(30, "hard")).toBeGreaterThan(calculateScore(30, "easy"));
  expect(calculateScore(30, "easy")).toBeGreaterThan(calculateScore(300, "easy"));
});

it("no otorga puntos al usar la resolución automática", () => {
  expect(calculateScore(10, "hard", true)).toBe(0);
});

it("mantiene un mínimo de cien puntos", () => {
  expect(calculateScore(5000, "easy")).toBe(100);
});
