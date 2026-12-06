import { ref, shallowRef } from "vue";
import { puzzleFor } from "../game/generate";
import { isoSolve } from "../game/iso";
import { loadSave, type Solved, updateSave } from "../game/storage";
import type { IsoSolution, Mode, Model, Play } from "../game/types";

export type Tool = "draw" | "erase";
export type MessageKind = "" | "good" | "bad";

const INTRO: Record<Play, string> = {
  draw: "按住從一個點拖到下一個點，經過就畫好，可以一筆連著畫；右鍵擦掉。畫在畫板哪個位置都可以，畫對了會自動過關。",
  reverse: "看左邊的立體圖，在三個格子裡按住拖過一個個點，畫出上、前、右視圖，右鍵擦掉。",
  build: "點地板或積木往上疊，右鍵拿掉，堆出符合三視圖的形狀。",
};
/** the first level of each play shows how it is done */
const FIRST: Record<Play, string> = {
  draw: "第 1 題是描線關：按住沿著綠色虛線拖過每個點，經過就畫好。描完對照左邊的三視圖，看每一面是怎麼畫出來的。",
  reverse:
    "第 1 題是描線關：按住沿著綠色虛線拖過每個點，把三個視圖描出來。描完對照左邊的立體圖，看每個方向看到的是哪些面。",
  build:
    "第 1 題是示範關：亮起來的格子上寫著還要疊幾塊，照著點。疊完看下面你堆出來的三視圖，和左邊的題目對一對。",
};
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
/** how the puzzle on screen was solved, 0 while it is not */
export const done = ref<0 | Solved>(0);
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
/**
 * `cheer` is false when a saved, already solved sheet is only being loaded;
 * `helped` when the answer was on show while the player finished it.
 */
export function markDone(cheer = true, helped = false) {
  if (cheer) cheers.value++;
  // loading keeps the mark it was saved with; solving alone later replaces a helped mark, never the reverse
  const mark = !cheer && done.value ? done.value : helped && done.value !== 1 ? 2 : 1;
  done.value = mark;
  updateSave((s) => ((s.done ??= {})[slot()] = mark));
}

function load(pl: Play, md: Mode, n: number) {
  play.value = pl;
  mode.value = pl === "build" ? "cube" : md; // build play only stacks cubes
  level.value = Math.max(1, n);
  puzzle.value = puzzleFor(pl, mode.value, level.value);
  sol.value = isoSolve(puzzle.value)!; // generate only returns shapes isoSolve can draw
  done.value = loadSave().done?.[slot()] ?? 0;
  tool.value = "draw";
  updateSave((s) => {
    s.play = pl;
    s.mode = mode.value;
    (s.lv ??= {})[mode.value] = level.value;
  });
  say((level.value === 1 ? FIRST : INTRO)[pl]);
  // the address always names the puzzle on screen, so copying it shares that puzzle
  history.replaceState(null, "", `#${pl}-${mode.value}-${level.value}`);
}

/** the puzzle a link points at ("#reverse-slope-12"); levels are generated from their number alone */
function linked(): boolean {
  const m = /^#(draw|reverse|build)-(cube|slope)-(\d{1,6})$/.exec(location.hash);
  if (m) load(m[1] as Play, m[2] as Mode, Number(m[3]));
  return !!m;
}
if (!linked()) {
  const s = loadSave();
  const md = s.mode === "slope" ? "slope" : "cube";
  load(PLAYS.find((p) => p === s.play) ?? "draw", md, savedLevel(md));
}
// a link opened in the tab the game is already in
addEventListener("hashchange", linked);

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
