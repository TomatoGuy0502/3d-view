import { ref, shallowRef } from "vue";
import { puzzleFor } from "../game/generate";
import { isoSolve } from "../game/iso";
import { loadSave, updateSave } from "../game/storage";
import type { IsoSolution, Mode, Model, Play } from "../game/types";

export type Tool = "draw" | "erase";
export type MessageKind = "" | "good" | "bad";

const INTRO: Record<Play, string> = {
  draw: "按住從一個點拖到下一個點，經過就畫好，可以一筆連著畫；右鍵擦掉。畫在畫板哪個位置都可以，畫對了會自動過關。",
  reverse: "看左邊的立體圖，在三個格子裡按住拖過一個個點，畫出上、前、右視圖，右鍵擦掉。",
  build: "點地板或積木往上疊，右鍵拿掉，堆出符合三視圖的形狀。",
};
const TRACE =
  "第 1 題是描線關：按住沿著綠色虛線拖過每個點，經過就畫好。描完對照左邊的三視圖，看每一面是怎麼畫出來的。";
const PLAYS: readonly Play[] = ["draw", "reverse", "build"];

// One game per page: state lives at module level so every component shares it.
// What is common to all three plays is here; each play keeps its own answer sheet.
export const play = ref<Play>("draw");
export const mode = ref<Mode>("cube");
export const level = ref(1);
/** replaced on every load, so plays watch it to reset their sheet */
export const puzzle = shallowRef<Model>(undefined!);
export const sol = shallowRef<IsoSolution>(undefined!);
export const tool = ref<Tool>("draw");
export const done = ref(false);
export const message = ref<{ text: string; kind: MessageKind }>({ text: "", kind: "" });

/**
 * save key of the current puzzle; draw play keeps the POC's "mode:level".
 * The other plays use "@" since their puzzles changed: saves under the old "play:" keys are ignored.
 */
export const slot = (n = level.value) =>
  (play.value === "draw" ? "" : play.value + "@") + mode.value + ":" + n;
const savedLevel = (md: Mode) => loadSave().lv?.[md] ?? 1;

export function say(text: string, kind: MessageKind = "") {
  message.value = { text, kind };
}
/** goes up each time the player solves a puzzle: the cue to celebrate */
export const cheers = ref(0);
/** `cheer` is false when a saved, already solved sheet is only being loaded */
export function markDone(cheer = true) {
  if (cheer) cheers.value++;
  done.value = true;
  updateSave((s) => ((s.done ??= {})[slot()] = 1));
}

function load(pl: Play, md: Mode, n: number) {
  play.value = pl;
  mode.value = pl === "build" ? "cube" : md; // build play only stacks cubes
  level.value = Math.max(1, n);
  puzzle.value = puzzleFor(pl, mode.value, level.value);
  sol.value = isoSolve(puzzle.value)!; // generate only returns shapes isoSolve can draw
  done.value = !!loadSave().done?.[slot()];
  tool.value = "draw";
  updateSave((s) => {
    s.play = pl;
    s.mode = mode.value;
    (s.lv ??= {})[mode.value] = level.value;
  });
  say(pl === "draw" && level.value === 1 ? TRACE : INTRO[pl]);
}

{
  const s = loadSave();
  const md = s.mode === "slope" ? "slope" : "cube";
  load(PLAYS.find((p) => p === s.play) ?? "draw", md, savedLevel(md));
}

export function useGame() {
  return {
    play,
    mode,
    level,
    puzzle,
    sol,
    tool,
    done,
    message,
    setPlay: (pl: Play) => load(pl, mode.value, savedLevel(mode.value)),
    setMode: (md: Mode) => load(play.value, md, savedLevel(md)),
    setLevel: (n: number) => load(play.value, mode.value, n),
    prevLevel: () => load(play.value, mode.value, level.value - 1),
    nextLevel: () => load(play.value, mode.value, level.value + 1),
  };
}
