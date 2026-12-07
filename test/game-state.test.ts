import { expect, test, vi } from "vite-plus/test";

// The game state reads the page as it loads: the few browser parts it touches, without a DOM library
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
});
vi.stubGlobal("location", { hash: "" });
vi.stubGlobal("history", { replaceState: () => {} });
vi.stubGlobal("addEventListener", () => {});
await import("vue"); // before `document` exists, so Vue sets itself up as on a server
vi.stubGlobal("document", { documentElement: { dataset: {} } });
store.set(
  "iso-puzzle-2",
  JSON.stringify({ play: "draw", mode: "slope", lv: { cube: 15, slope: 3 } }),
);

const { done, level, mode, puzzle, sol, useGame } = await import("../src/composables/useGame");
const { useBuild } = await import("../src/composables/useBuild");
const { useDrawing } = await import("../src/composables/useDrawing");
const { centred } = await import("../src/game/board");
const save = () => JSON.parse(store.get("iso-puzzle-2")!);

test("trying build play from slope keeps the cube level", () => {
  const game = useGame();
  expect([mode.value, level.value]).toEqual(["slope", 3]);
  game.setPlay("build");
  expect([mode.value, level.value]).toEqual(["cube", 15]);
  game.setPlay("draw");
  expect(save().lv).toEqual({ cube: 15, slope: 3 });
});

test("clear and undo keep a puzzle finished with the answer shown as helped", async () => {
  useGame().setLevel(5);
  await Promise.resolve(); // the sheet loads the new puzzle in a watcher
  const sheet = useDrawing();
  sheet.reveal();
  sheet.beginStroke();
  sheet.add(centred(sol.value.segs).keys);
  sheet.endStroke();
  expect(done.value).toBe(2);
  sheet.clear();
  sheet.undo();
  expect(done.value).toBe(2);
  expect(save().done["cube:5"]).toBe(2);
});

test("build play shares the sheet rules: solved with help, clear and undo keep the mark", async () => {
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
