import { expect, test } from "vite-plus/test";
import { centred, diff, KX, MY, onBoard, toScreen } from "../src/game/board";
import { dayOf, isDay, prevDay } from "../src/game/day";
import { dailyPuzzle, generate, puzzleFor } from "../src/game/generate";
import { buildFaces, isoSolve } from "../src/game/iso";
import { segEnds, shiftKey, unitsBetween } from "../src/game/lattice";
import { blank, topsVisible, trim } from "../src/game/model";
import { camera, HOME, solidFaces } from "../src/game/solid";
import { countSolutions } from "../src/game/solver";
import { viewSolution, viewUnits } from "../src/game/viewDrawing";
import { gridEdges, views, viewSig } from "../src/game/views";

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

test("reverse play: drawing every outline and step line reproduces the views", () => {
  const m = blank(2, 1);
  m.h[0][0] = 2;
  m.s[1][0] = "R";
  const sol = viewSolution(views(m));
  const mine = new Set([
    // top 2×1: outline + the line between cube and wedge
    ...viewUnits("top", [0, 0], [2, 0], true)!,
    ...viewUnits("top", [0, 1], [2, 1], true)!,
    ...["0", "1", "2"].flatMap((x) => viewUnits("top", [+x, 0], [+x, 1], true)!),
    // front 2×2: the cube's upper half, then the wedge's diagonal
    ...viewUnits("front", [0, 0], [2, 0], true)!,
    ...viewUnits("front", [0, 0], [0, 2], true)!,
    ...viewUnits("front", [0, 2], [1, 2], true)!,
    ...viewUnits("front", [1, 2], [1, 1], true)!, // cube and wedge share the front plane below
    ...viewUnits("front", [1, 1], [2, 0], true)!,
    // side 1×2: outline + the wedge's upper edge
    ...viewUnits("side", [0, 0], [0, 2], true)!,
    ...viewUnits("side", [1, 0], [1, 2], true)!,
    ...["0", "1", "2"].flatMap((y) => viewUnits("side", [0, +y], [1, +y], true)!),
  ]);
  expect(mine).toEqual(sol);
  expect(viewUnits("front", [0, 0], [1, 1], false)).toBeNull();
  expect(viewUnits("front", [0, 0], [2, 1], true)).toBeNull();
});

test("reverse play puzzles never hide a column", () => {
  const hidden = blank(2, 2);
  hidden.h = [
    [1, 1], // back-left column sits behind the tall front-right one
    [3, 1],
  ];
  expect(topsVisible(hidden)).toBe(false);
  for (const mode of ["cube", "slope"] as const)
    for (let level = 1; level <= 6; level++)
      expect(topsVisible(generate(mode, level, topsVisible))).toBe(true);
});

test("build play: a shape counts wherever it stands on the floor", () => {
  const m = generate("cube", 4);
  const floor = blank(4, 4);
  m.h.forEach((col, x) => col.forEach((h, y) => (floor.h[x + 4 - m.W][y + 4 - m.D] = h)));
  expect(viewSig(views(trim(floor)!))).toBe(viewSig(views(m)));
  expect(trim(blank(4, 4))).toBeNull();
});

test("the three plays never share a puzzle at the same level", () => {
  for (const mode of ["cube", "slope"] as const)
    for (let level = 1; level <= 12; level++) {
      const shapes = (["draw", "reverse", "build"] as const).map((p) =>
        JSON.stringify(puzzleFor(p, mode, level)),
      );
      expect(new Set(shapes).size).toBe(3);
      expect(shapes[0]).toBe(JSON.stringify(generate(mode, level))); // draw keeps its puzzles
    }
});

test("the solid seen from the board's own angle is the isometric picture", () => {
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const home = camera(HOME.yaw, HOME.pitch);
  const [X, Y] = home.flat([1, 2, 3]);
  const [ex, ey] = toScreen(1 - 3, 2 + 3);
  expect(X).toBeCloseTo(ex);
  expect(Y).toBeCloseTo(ey);
  // facing the viewer = exactly the faces the flat picture shows
  for (let level = 1; level <= 6; level++) {
    const m = generate("cube", level);
    const facing = solidFaces(m).filter((f) => dot(f.n, home.toward) > 1e-6);
    expect(facing).toHaveLength(buildFaces(m).length);
  }
  // two cubes side by side: 8 faces, and the seams between coplanar faces are not lines
  const m = blank(2, 1);
  m.h[0][0] = m.h[1][0] = 1;
  const F = solidFaces(m);
  expect(F).toHaveLength(8);
  expect(F.reduce((n, f) => n + f.lines.length, 0)).toBe(26);
  // a wedge: slope, full back side, two triangles
  const w = blank(1, 1);
  w.s[0][0] = "F";
  expect(
    solidFaces(w)
      .map((f) => f.pts.length)
      .sort((p, q) => p - q),
  ).toEqual([3, 3, 4, 4]);
});

test("every drawing fits the dot board", () => {
  // the board is only as large as the largest solid: 4×4 columns, 4 high
  for (const mode of ["cube", "slope"] as const)
    for (let level = 1; level <= 60; level++) {
      const { keys } = centred(isoSolve(puzzleFor("draw", mode, level))!.segs);
      for (const k of keys)
        for (const [a, b] of segEnds(k)) {
          expect(a + b).toBeGreaterThanOrEqual(0);
          expect(a + b).toBeLessThanOrEqual(KX);
          expect(a - b).toBeGreaterThanOrEqual(0);
          expect(a - b).toBeLessThanOrEqual(MY);
        }
    }
});

test("a drawing off the board is moved back onto it", () => {
  const far = ["9,-1,0", "10,-1,1"]; // columns 8 to 10 of the old, wider board
  expect(onBoard(far)).toBe(false);
  expect(onBoard(centred(new Set(far)).keys)).toBe(true);
});

test("days: the player's own date, real dates only, and the day before across months and years", () => {
  expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  expect(dayOf(new Date(2026, 0, 6, 0, 1))).toBe("2026-01-06");
  expect([isDay("2026-12-07"), isDay("2026-02-30"), isDay("2026-1-5"), isDay("x")]).toEqual([
    true,
    false,
    false,
    false,
  ]);
  expect(prevDay("2026-03-01")).toBe("2026-02-28");
  expect(prevDay("2026-01-01")).toBe("2025-12-31");
});

test("each day has three different cube puzzles of the middle size, the same for everyone", () => {
  let day = "2026-12-31";
  for (let i = 0; i < 40; i++, day = prevDay(day)) {
    const [d, r, b] = (["draw", "reverse", "build"] as const).map((p) => dailyPuzzle(p, day));
    expect(dailyPuzzle("draw", day)).toEqual(d);
    expect(new Set([d, r, b].map((m) => JSON.stringify(m))).size).toBe(3);
    for (const m of [d, r, b]) {
      expect(Math.max(m.W, m.D)).toBeLessThanOrEqual(3);
      expect(m.s.flat().every((s) => s === "")).toBe(true);
    }
    expect(countSolutions(d, false, 20000)).toBe(1);
    expect(topsVisible(r)).toBe(true);
  }
  expect(dailyPuzzle("draw", "2026-12-07")).not.toEqual(dailyPuzzle("draw", "2026-12-08"));
});
