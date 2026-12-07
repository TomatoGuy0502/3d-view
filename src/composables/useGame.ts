import { computed, ref, shallowRef } from "vue";
import { t } from "../i18n";
import { dayOf, isDay } from "../game/day";
import { dailyPuzzle, PLAYS, puzzleFor } from "../game/generate";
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
/** the difficulty and level of the levels; a daily puzzle leaves them as they were */
export const mode = ref<Mode>("cube");
export const level = ref(1);
/** the day of the daily puzzle on screen ("2026-12-07"), null for a level */
export const day = ref<string | null>(null);
/** replaced on every load, so plays watch it to reset their sheet */
export const puzzle = shallowRef<Model>(undefined!);
export const sol = shallowRef<IsoSolution>(undefined!);
export const tool = ref<Tool>("draw");
/** how the puzzle on screen was solved, 0 while it is not */
export const done = ref<0 | Solved>(0);
/** `text` is made on every render, so the message follows a change of language */
export const message = ref<{ text: () => string; kind: MessageKind }>({ text: () => "", kind: "" });
/** the first level of each play shows how it is done; daily puzzles never do */
export const tutorial = computed(() => !day.value && level.value === 1);

/** the plays solved of the day on screen, today's still to do, and the days in a row all done */
export const daily = ref({ solved: [] as Play[], todayLeft: 0, streak: 0 });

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
let now = () => new Date();
/** shortcut: read when needed, so a game left open past midnight moves on at its next load */
const today = () => dayOf(now());
/** the puzzle on screen */
export const place = (): Place => ({
  play: play.value,
  mode: mode.value,
  level: level.value,
  ...(day.value && { day: day.value }),
});

export function say(text: () => string, kind: MessageKind = "") {
  message.value = { text, kind };
}
/** goes up each time the player solves a puzzle: the cue to celebrate */
export const cheers = ref(0);

function readDaily() {
  daily.value = {
    solved: day.value ? progress.solvedOn(day.value) : [],
    todayLeft: PLAYS.length - progress.solvedOn(today()).length,
    streak: progress.streak(today()),
  };
}
/**
 * `cheer` is false when a saved, already solved sheet is only being loaded;
 * `helped` when the answer was on show while the player finished it.
 */
export function markDone(cheer = true, helped = false) {
  if (cheer) cheers.value++;
  done.value = progress.solve(place(), helped, !cheer);
  const d = day.value;
  if (!d) return;
  const all = progress.solvedOn(d).length === PLAYS.length;
  // a day counts towards the streak only when finished on that day, not made up later
  if (all && d === today()) progress.finishDay(d);
  readDaily();
  if (!all || !cheer) return;
  const n = daily.value.streak;
  say(() => (d === today() ? t("daily.complete", { n }) : t("daily.dayComplete")), "good");
}

/** opens a level, or with `d` the daily puzzle of `pl` on that day */
function load(pl: Play, md: Mode, n: number, d: string | null = null) {
  play.value = pl;
  day.value = d;
  if (!d) {
    mode.value = pl === "build" ? "cube" : md; // build play only stacks cubes
    level.value = Math.max(1, n);
  }
  puzzle.value = d ? dailyPuzzle(pl, d) : puzzleFor(pl, mode.value, level.value);
  sol.value = isoSolve(puzzle.value)!; // generate only returns shapes isoSolve can draw
  done.value = progress.mark(place());
  tool.value = "draw";
  if (!d) progress.open(place());
  readDaily();
  const intro = (tutorial.value ? FIRST : INTRO)[pl];
  say(d ? () => t("daily.intro", { intro: intro() }) : intro);
  // the address always names the puzzle on screen, so copying it shares that puzzle
  address.write(here());
}
/** the address of the puzzle on screen: "#reverse-slope-12" or "#daily-2026-12-07-reverse" */
export const here = () =>
  day.value ? `#daily-${day.value}-${play.value}` : `#${play.value}-${mode.value}-${level.value}`;
/** back to the levels, where the player left off */
function resume() {
  const last = progress.last();
  const md = last.mode === "slope" ? "slope" : "cube";
  load(PLAYS.find((p) => p === last.play) ?? "draw", md, progress.level(md));
}
/** a daily puzzle of `d`: the play asked for, else the first one not yet solved */
function openDay(d: string, pl?: Play) {
  const solved = progress.solvedOn(d);
  load(pl ?? PLAYS.find((p) => !solved.includes(p)) ?? PLAYS[0], mode.value, level.value, d);
}

/**
 * The puzzle a link points at: a level ("#reverse-slope-12", generated from its number alone) or
 * a daily puzzle ("#daily-2026-12-07-reverse"; a day yet to come, or no real day, opens today's).
 */
function linked(at = address.read()): boolean {
  const m = /^#(draw|reverse|build)-(cube|slope)-(\d{1,6})$/.exec(at);
  if (m) load(m[1] as Play, m[2] as Mode, Number(m[3]));
  const dm = /^#daily-([\d-]+)-(draw|reverse|build)$/.exec(at);
  if (dm) openDay(isDay(dm[1]) && dm[1] <= today() ? dm[1] : today(), dm[2] as Play);
  return !!(m || dm);
}

/**
 * Opens the game on the puzzle the address names, else where the player left off. Everything
 * the game keeps goes to `store`; main.ts passes the browser's, tests their own (and a clock).
 * Calling it again starts over with the new store and address.
 */
export function startGame(store: Store, at: Address, clock = () => new Date()) {
  progress = createProgress(store);
  address = at;
  now = clock;
  if (!linked()) resume();
  at.onChange(() => linked());
}
/** opens the puzzle `hash` names, as a link would; anything else is ignored */
export const follow = (hash: string) => linked(hash);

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
    day,
    daily,
    /** among the daily puzzles, switches to another of the same day */
    setPlay: (pl: Play) => {
      if (day.value) return openDay(day.value, pl);
      // build play is cubes only: open it at the cube level, so the slope level never overwrites it
      const md = pl === "build" ? "cube" : mode.value;
      load(pl, md, progress.level(md));
    },
    // choosing a difficulty or a level leaves the daily puzzles
    setMode: (md: Mode) => load(play.value, md, progress.level(md)),
    setLevel: (n: number) => load(play.value, mode.value, n),
    prevLevel: () => load(play.value, mode.value, level.value - 1),
    nextLevel: () => load(play.value, mode.value, level.value + 1),
    /** on a level: today's daily puzzles, at the first one not yet solved; on a daily puzzle: back to the levels */
    toggleDaily: () => (day.value ? resume() : openDay(today())),
    /** after a solve: the next level, the day's next unsolved puzzle, or back to the levels */
    next() {
      if (!day.value) return load(play.value, mode.value, level.value + 1);
      const left = PLAYS.find((p) => !daily.value.solved.includes(p));
      if (left) openDay(day.value, left);
      else resume();
    },
  };
}
