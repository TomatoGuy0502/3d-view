import { expect, test } from "vite-plus/test";
import { centred, diff } from "./board";
import { generate } from "./generate";
import { isoSolve } from "./iso";
import { shiftKey, unitsBetween } from "./lattice";
import { blank } from "./model";
import { countSolutions } from "./solver";
import { gridEdges, views } from "./views";

test("a single cube draws as a hexagon with three inner edges", () => {
  const m = blank(1, 1);
  m.h[0][0] = 1;
  expect(isoSolve(m)!.segs.size).toBe(9);
  // each view of a cube is a plain square outline
  const v = views(m);
  for (const g of [v.top, v.front, v.side]) expect(gridEdges(g).segs).toHaveLength(4);
});

test("a wedge needs a slanted line", () => {
  const m = blank(1, 1);
  m.s[0][0] = "R";
  expect([...isoSolve(m)!.segs].some((k) => k.endsWith(",3"))).toBe(true);
});

test("levels are deterministic, drawable and have exactly one answer", () => {
  for (const mode of ["cube", "slope"] as const)
    for (let level = 1; level <= 6; level++) {
      const m = generate(mode, level);
      expect(generate(mode, level)).toEqual(m);
      expect(isoSolve(m)).not.toBeNull();
      expect(countSolutions(m, mode === "slope", 20000)).toBe(1);
    }
});

test("the answer is accepted anywhere on the board, and mistakes are counted", () => {
  const sol = isoSolve(generate("cube", 3))!.segs;
  const mine = new Set(centred(sol).keys.map((k) => shiftKey(k, 1, -1)));
  expect(diff(sol, mine)).toMatchObject({ extra: new Set(), missing: [] });
  const [first] = mine;
  mine.delete(first);
  expect(diff(sol, mine).missing).toHaveLength(1);
});

test("lines only follow the five lattice directions", () => {
  expect(unitsBetween([0, 0], [3, 0])).toHaveLength(3);
  expect(unitsBetween([0, 0], [-2, 4])).toHaveLength(2);
  expect(unitsBetween([0, 0], [1, 1])).toBeNull();
});
