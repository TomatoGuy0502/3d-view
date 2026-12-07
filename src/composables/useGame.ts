import { ref, shallowRef } from "vue";
import { t } from "../i18n";
import { PLAYS, puzzleFor } from "../game/generate";
import { isoSolve } from "../game/iso";
import {
  createProgress,
  type Place,
  type Progress,
  type Solved,
  type Store,
} from "../game/progress";
import type { IsoSolution, Mode, Model, Play } from "../game/types";

export type Tool = "draw" | "erase";
export type MessageKind = "" | "good" | "bad";

const INTRO: Record<Play, () => string> = {
  draw: () => t("msg.intro.draw"),
  reverse: () => t("msg.intro.reverse"),
  build: () => t("msg.intro.build"),
};
/** the first level of each play shows how it is done */
const FIRST: Record<Play, () => string> = {
  draw: () => t("msg.first.draw"),
  reverse: () => t("msg.first.reverse"),
  build: () => t("msg.first.build"),
};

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
/** `text` is made on every render, so the message follows a change of language */
export const message = ref<{ text: () => string; kind: MessageKind }>({ text: () => "", kind: "" });

/** the address bar: it names the puzzle on screen, and a link can point it at another */
export interface Address {
  read(): string;
  write(hash: string): void;
  /** `go` runs when the address is changed from outside, such as a link opened in this tab */
  onChange(go: () => void): void;
}
/** what the player has done; set by startGame */
export let progress: Progress;
let address: Address;
/** the puzzle on screen */
export const place = (): Place => ({ play: play.value, mode: mode.value, level: level.value });

export function say(text: () => string, kind: MessageKind = "") {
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
  done.value = progress.solve(place(), helped, !cheer);
}

function load(pl: Play, md: Mode, n: number) {
  play.value = pl;
  mode.value = pl === "build" ? "cube" : md; // build play only stacks cubes
  level.value = Math.max(1, n);
  puzzle.value = puzzleFor(pl, mode.value, level.value);
  sol.value = isoSolve(puzzle.value)!; // generate only returns shapes isoSolve can draw
  done.value = progress.mark(place());
  tool.value = "draw";
  progress.open(place());
  say((level.value === 1 ? FIRST : INTRO)[pl]);
  // the address always names the puzzle on screen, so copying it shares that puzzle
  address.write(`#${pl}-${mode.value}-${level.value}`);
}

/** the puzzle a link points at ("#reverse-slope-12"); levels are generated from their number alone */
function linked(): boolean {
  const m = /^#(draw|reverse|build)-(cube|slope)-(\d{1,6})$/.exec(address.read());
  if (m) load(m[1] as Play, m[2] as Mode, Number(m[3]));
  return !!m;
}

/**
 * Opens the game on the puzzle the address names, else where the player left off. Everything
 * the game keeps goes to `store`; main.ts passes the browser's, tests their own. Calling it again
 * starts over with the new store and address.
 */
export function startGame(store: Store, at: Address) {
  progress = createProgress(store);
  address = at;
  if (!linked()) {
    const last = progress.last();
    const md = last.mode === "slope" ? "slope" : "cube";
    load(PLAYS.find((p) => p === last.play) ?? "draw", md, progress.level(md));
  }
  at.onChange(linked);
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
    setPlay: (pl: Play) => {
      // build play is cubes only: open it at the cube level, so the slope level never overwrites it
      const md = pl === "build" ? "cube" : mode.value;
      load(pl, md, progress.level(md));
    },
    setMode: (md: Mode) => load(play.value, md, progress.level(md)),
    setLevel: (n: number) => load(play.value, mode.value, n),
    prevLevel: () => load(play.value, mode.value, level.value - 1),
    nextLevel: () => load(play.value, mode.value, level.value + 1),
  };
}
