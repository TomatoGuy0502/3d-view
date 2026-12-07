import { expect, test } from "vite-plus/test";
import { createProgress } from "../src/game/progress";

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};
const draw5 = { play: "draw", mode: "cube", level: 5 } as const;

test("solving alone replaces a helped mark, never the reverse; a restored sheet keeps its mark", () => {
  const p = createProgress(memory());
  expect(p.mark(draw5)).toBe(0);
  expect(p.solve(draw5, true)).toBe(2);
  expect(p.solve(draw5, true, true)).toBe(2);
  expect(p.solve(draw5, false)).toBe(1);
  expect(p.solve(draw5, true)).toBe(1);
  expect(p.solve({ ...draw5, level: 6 }, false, true)).toBe(1); // restored with no mark yet
});

test("saves keep their old keys, and each play keeps its own sheets and marks", () => {
  const store = memory();
  // a save written before the Progress module: draw play under "mode:level"
  store.setItem(
    "iso-puzzle-2",
    JSON.stringify({ done: { "cube:5": 2, "reverse@cube:7": 1 }, draw: { "cube:5": ["0,0,0"] } }),
  );
  const p = createProgress(store);
  expect(p.mark(draw5)).toBe(2);
  expect(p.sheet(draw5)).toEqual(["0,0,0"]);
  expect(p.sheet({ ...draw5, play: "reverse" })).toBeUndefined();
  expect([...p.marks("draw", "cube")]).toEqual([[5, 2]]);
  expect([...p.marks("reverse", "cube")]).toEqual([[7, 1]]);
  p.keepSheet({ ...draw5, play: "build" }, [[1]]);
  expect(p.sheet({ ...draw5, play: "build" })).toEqual([[1]]);
  expect(p.sheet(draw5)).toEqual(["0,0,0"]);
});

test("levels are kept per difficulty, and forgetting keeps the play and difficulty", () => {
  const p = createProgress(memory());
  expect(p.level("slope")).toBe(1);
  p.open({ play: "reverse", mode: "slope", level: 4 });
  p.open({ play: "draw", mode: "cube", level: 9 });
  expect([p.level("cube"), p.level("slope")]).toEqual([9, 4]);
  p.solve(draw5, false);
  p.forget();
  expect([p.level("cube"), p.mark(draw5), p.last().play]).toEqual([1, 0, "draw"]);
});

test("blocked or broken storage only forgets", () => {
  const p = createProgress({
    getItem: () => "{not json",
    setItem: () => {
      throw new Error("quota");
    },
  });
  expect(p.solve(draw5, false)).toBe(1);
  expect(p.level("cube")).toBe(1);
});

test("daily puzzles are kept apart from the levels, and a streak counts days finished in a row", () => {
  const p = createProgress(memory());
  const daily = (play: "draw" | "reverse" | "build", day: string) =>
    ({ play, mode: "cube", level: 5, day }) as const;
  p.solve(daily("draw", "2026-12-07"), false);
  expect(p.mark(draw5)).toBe(0); // the level of the same number is untouched
  expect([...p.marks("draw", "cube")]).toEqual([]);
  expect(p.solvedOn("2026-12-07")).toEqual(["draw"]);

  for (const day of ["2026-11-30", "2026-12-01", "2026-12-05", "2026-12-06"]) p.finishDay(day);
  // today is still open: the streak runs up to yesterday
  expect(p.streak("2026-12-07")).toBe(2);
  p.finishDay("2026-12-07");
  expect(p.streak("2026-12-07")).toBe(3);
  // a day missed breaks it
  expect(p.streak("2026-12-09")).toBe(0);
  // across a month
  expect(p.streak("2026-12-01")).toBe(2);
});
