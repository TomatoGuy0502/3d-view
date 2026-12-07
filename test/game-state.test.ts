import { expect, test } from "vite-plus/test";
import { useBuild } from "../src/composables/useBuild";
import { useDrawing } from "../src/composables/useDrawing";
import {
  done,
  level,
  message,
  mode,
  puzzle,
  sol,
  startGame,
  useGame,
} from "../src/composables/useGame";
import { useReverse } from "../src/composables/useReverse";
import { useStroke } from "../src/composables/useStroke";
import { centred } from "../src/game/board";
import { segEnds, unitsBetween } from "../src/game/lattice";
import type { Pt } from "../src/game/types";
import { viewSolution } from "../src/game/viewDrawing";
import { views } from "../src/game/views";

/** a new game on an in-memory store, opened at `hash` on 2026-12-07; returns what it keeps and where it points */
async function fresh(save: object = {}, hash = "") {
  const store = new Map([["iso-puzzle-2", JSON.stringify(save)]]);
  const at = { hash };
  startGame(
    { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    { read: () => at.hash, write: (h) => (at.hash = h), onChange: () => {} },
    () => new Date(2026, 11, 7, 10),
  );
  await Promise.resolve(); // the sheets load the puzzle in a watcher
  return { save: () => JSON.parse(store.get("iso-puzzle-2")!), at };
}

test("a link opens its puzzle, else the game opens where the player left off", async () => {
  await fresh({ play: "reverse", mode: "slope", lv: { slope: 3 } }, "#build-cube-12");
  expect([useGame().play.value, mode.value, level.value]).toEqual(["build", "cube", 12]);
  const { at } = await fresh({ play: "reverse", mode: "slope", lv: { slope: 3 } }, "#nonsense");
  expect([useGame().play.value, mode.value, level.value]).toEqual(["reverse", "slope", 3]);
  useGame().nextLevel();
  expect(at.hash).toBe("#reverse-slope-4");
});

test("trying build play from slope keeps the cube level", async () => {
  const { save } = await fresh({ play: "draw", mode: "slope", lv: { cube: 15, slope: 3 } });
  const game = useGame();
  expect([mode.value, level.value]).toEqual(["slope", 3]);
  game.setPlay("build");
  expect([mode.value, level.value]).toEqual(["cube", 15]);
  game.setPlay("draw");
  expect(save().lv).toEqual({ cube: 15, slope: 3 });
});

test("clear and undo keep a puzzle finished with the answer shown as helped", async () => {
  const { save } = await fresh();
  useGame().setLevel(5);
  await Promise.resolve(); // the sheet loads the new puzzle in a watcher
  const sheet = useDrawing();
  sheet.reveal();
  sheet.stroke().add(centred(sol.value.segs).keys);
  expect(done.value).toBe(2);
  sheet.clear();
  sheet.undo();
  expect(done.value).toBe(2);
  expect(save().done["cube:5"]).toBe(2);
});

test("build play shares the sheet rules: solved with help, clear and undo keep the mark", async () => {
  const { save } = await fresh();
  useGame().setPlay("build");
  useGame().setLevel(4);
  await Promise.resolve();
  const floor = useBuild();
  floor.reveal();
  const m = puzzle.value;
  for (let x = 0; x < m.W; x++)
    for (let y = 0; y < m.D; y++) for (let k = 0; k < m.h[x][y]; k++) floor.tap(x, y, false);
  expect([floor.solved.value, done.value]).toEqual([true, 2]);
  floor.clear();
  expect(floor.solved.value).toBe(false);
  floor.undo();
  expect([floor.solved.value, done.value]).toEqual([true, 2]);
  expect(save().build["build@cube:4"]).toEqual(floor.model.value.h);
});

test("a stroke draws to each dot it reaches, is one undo step, and ends when it solves the sheet", async () => {
  await fresh();
  useGame().setLevel(7);
  await Promise.resolve();
  const sheet = useDrawing();
  // the pen's events carry the dot they are at (and the piece under them, to erase)
  type Ev = PointerEvent & { dot: Pt; key?: string };
  const ev = (dot: Pt, more: { button?: number; key?: string } = {}) =>
    ({
      dot,
      button: 0,
      pointerId: 1,
      currentTarget: { setPointerCapture() {} },
      ...more,
    }) as unknown as Ev;
  const stroke = useStroke<Pt>(sheet, {
    start: (e) => ({ dot: (e as Ev).dot, at: (e as Ev).dot }),
    reach: (e) => ({ dot: (e as Ev).dot, at: (e as Ev).dot }),
    line: unitsBetween,
    piece: (e) => (e as Ev).key ?? null,
  });

  stroke.down(ev([0, 0]));
  stroke.move(ev([1, 0]));
  stroke.up(ev([2, 0]));
  const drawn = [...sheet.mine.value];
  expect(drawn).toHaveLength(2);
  stroke.down(ev([0, 0], { button: 2, key: drawn[0] })); // right button erases
  stroke.up(ev([0, 0], { button: 2, key: drawn[1] }));
  expect(sheet.mine.value.size).toBe(0);
  sheet.undo(); // the whole erasing stroke comes back at once
  expect(sheet.mine.value.size).toBe(2);
  sheet.undo();

  for (const k of centred(sol.value.segs).keys) {
    const [p, q] = segEnds(k);
    stroke.down(ev(p));
    stroke.up(ev(q));
  }
  expect(sheet.solved.value).toBe(true);
  expect(stroke.down(ev([0, 0]))).toBe(false); // a solved sheet takes no strokes
});

/** answers the puzzle on screen, whichever play it is */
function solveHere() {
  const { play } = useGame();
  if (play.value === "draw") useDrawing().stroke().add(centred(sol.value.segs).keys);
  if (play.value === "reverse")
    useReverse()
      .stroke()
      .add([...viewSolution(views(puzzle.value))]);
  if (play.value === "build") {
    const m = puzzle.value;
    for (let x = 0; x < m.W; x++)
      for (let y = 0; y < m.D; y++) for (let k = 0; k < m.h[x][y]; k++) useBuild().tap(x, y, false);
  }
}

test("today's three daily puzzles in turn: no tutorial, a streak when all are done, then back to the levels", async () => {
  const { save, at } = await fresh({
    play: "reverse",
    mode: "cube",
    lv: { cube: 1 },
    days: ["2026-12-06"],
  });
  const game = useGame();
  game.toggleDaily();
  await Promise.resolve();
  expect([game.day.value, game.play.value, at.hash]).toEqual([
    "2026-12-07",
    "draw",
    "#daily-2026-12-07-draw",
  ]);
  expect(game.daily.value).toEqual({ solved: [], todayLeft: 3, streak: 1 });
  expect(useDrawing().marks.value).toBeNull(); // level 1 traces; a daily puzzle does not
  for (const next of ["reverse", "build"]) {
    solveHere();
    game.next();
    await Promise.resolve();
    expect(game.play.value).toBe(next);
  }
  solveHere();
  expect(game.daily.value).toEqual({
    solved: ["draw", "reverse", "build"],
    todayLeft: 0,
    streak: 2,
  });
  expect(message.value.text()).toContain("2-day streak");
  expect(save().days).toEqual(["2026-12-06", "2026-12-07"]);
  expect(save().lv).toEqual({ cube: 1 }); // the levels are where they were
  game.next();
  expect([game.day.value, at.hash]).toEqual([null, "#reverse-cube-1"]);
  game.toggleDaily(); // the calendar button opens today's puzzles, and a second press leaves them
  expect(game.day.value).toBe("2026-12-07");
  game.toggleDaily();
  expect([game.day.value, at.hash]).toEqual([null, "#reverse-cube-1"]);
});

test("a daily link: a day to come opens today's, and a day made up later keeps the streak as it was", async () => {
  const { at } = await fresh({}, "#daily-2026-12-25-build");
  expect(at.hash).toBe("#daily-2026-12-07-build");
  const { save } = await fresh({}, "#daily-2026-12-06-draw");
  const game = useGame();
  for (let i = 0; i < 3; i++) {
    solveHere();
    if (i < 2) game.next();
    await Promise.resolve();
  }
  expect(game.daily.value.solved).toHaveLength(3);
  expect([save().days, game.daily.value.streak]).toEqual([undefined, 0]);
  expect(message.value.text()).toBe("All three puzzles of this day are done.");
});
