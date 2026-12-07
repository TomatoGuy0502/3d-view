import { expect, test } from "vite-plus/test";
import { useBuild } from "../src/composables/useBuild";
import { useDrawing } from "../src/composables/useDrawing";
import { done, level, mode, puzzle, sol, startGame, useGame } from "../src/composables/useGame";
import { useStroke } from "../src/composables/useStroke";
import { centred } from "../src/game/board";
import { segEnds, unitsBetween } from "../src/game/lattice";
import type { Pt } from "../src/game/types";

/** a new game on an in-memory store, opened at `hash`; returns what it keeps and where it points */
async function fresh(save: object = {}, hash = "") {
  const store = new Map([["iso-puzzle-2", JSON.stringify(save)]]);
  const at = { hash };
  startGame(
    { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    { read: () => at.hash, write: (h) => (at.hash = h), onChange: () => {} },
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
