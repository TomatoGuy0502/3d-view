import { prevDay } from "./day";
import { PLAYS } from "./generate";
import type { Mode, Play } from "./types";

/** 1 = solved alone, 2 = finished with the answer shown */
export type Solved = 1 | 2;

/** one puzzle: a play, a difficulty and a level, or a play on a day (a daily puzzle) */
export interface Place {
  play: Play;
  mode: Mode;
  level: number;
  /** set for a daily puzzle ("2026-12-07"): then mode and level do not matter */
  day?: string;
}

/** where the save is kept: localStorage in the browser, a map in tests */
export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface Save {
  play?: Play;
  mode?: Mode;
  /** current level per difficulty */
  lv?: Partial<Record<Mode, number>>;
  done?: Record<string, Solved>;
  /** drawn lines per slot (draw and reverse play) */
  draw?: Record<string, string[]>;
  /** stacked heights per slot (build play) */
  build?: Record<string, number[][]>;
  /** days whose three daily puzzles were all solved on that day */
  days?: string[];
}

const KEY = "iso-puzzle-2";

/**
 * Save key of one puzzle; draw play keeps the POC's "mode:level".
 * The other plays use "@" since their puzzles changed: saves under the old "play:" keys are ignored.
 * Daily puzzles: "daily@2026-12-07:reverse", apart from every level.
 */
const slot = ({ play, mode, level, day }: Place) =>
  day ? `daily@${day}:${play}` : (play === "draw" ? "" : play + "@") + mode + ":" + level;

/** What the player has done: where they were, which puzzles they solved, and their unfinished sheets */
export function createProgress(store: Store) {
  function read(): Save {
    try {
      return JSON.parse(store.getItem(KEY) ?? "{}") as Save;
    } catch {
      return {};
    }
  }
  function write(change: (s: Save) => void) {
    const s = read();
    change(s);
    try {
      store.setItem(KEY, JSON.stringify(s));
    } catch {
      // storage full or blocked: the game still works, it just forgets
    }
  }
  const mark = (p: Place): 0 | Solved => read().done?.[slot(p)] ?? 0;

  return {
    /** the play and difficulty open last time, unchecked: an old save may hold anything */
    last: (): { play?: unknown; mode?: unknown } => read(),
    /** the level last opened at a difficulty, 1 at first */
    level: (mode: Mode): number => read().lv?.[mode] ?? 1,
    /** remembers the puzzle on screen, to open it next time */
    open: (p: Place) =>
      write((s) => {
        s.play = p.play;
        s.mode = p.mode;
        (s.lv ??= {})[p.mode] = p.level;
      }),
    mark,
    /**
     * Records a solve and returns its mark. Solving alone replaces a helped mark, never the
     * reverse; `restored` (a solved sheet only being loaded or brought back) keeps the mark it has.
     */
    solve(p: Place, helped: boolean, restored = false): Solved {
      const had = mark(p);
      const m: Solved = restored && had ? had : helped && had !== 1 ? 2 : 1;
      write((s) => ((s.done ??= {})[slot(p)] = m));
      return m;
    },
    /** the mark of every level marked at a play and difficulty */
    marks(play: Play, mode: Mode): Map<number, Solved> {
      const prefix = slot({ play, mode, level: 0 }).slice(0, -1);
      const out = new Map<number, Solved>();
      for (const [k, m] of Object.entries(read().done ?? {}))
        if (k.startsWith(prefix)) out.set(Number(k.slice(prefix.length)), m);
      return out;
    },
    /** the sheet left at a puzzle, as it was kept */
    sheet: (p: Place): unknown => (p.play === "build" ? read().build : read().draw)?.[slot(p)],
    keepSheet: (p: Place, sheet: string[] | number[][]) =>
      write((s) => {
        if (p.play === "build") (s.build ??= {})[slot(p)] = sheet as number[][];
        else (s.draw ??= {})[slot(p)] = sheet as string[];
      }),
    /** the plays whose daily puzzle of `day` is solved */
    solvedOn: (day: string): Play[] =>
      PLAYS.filter((play) => mark({ play, mode: "cube", level: 0, day })),
    /** counts `day` towards the streak: call when its three puzzles are solved on that very day */
    finishDay: (day: string) =>
      write((s) => {
        if (!s.days?.includes(day)) (s.days ??= []).push(day);
      }),
    /** days in a row with all three daily puzzles done; today counts once done, until then it is open */
    streak(today: string): number {
      const days = new Set(read().days);
      let d = days.has(today) ? today : prevDay(today);
      let n = 0;
      for (; days.has(d); d = prevDay(d)) n++;
      return n;
    },
    /** forgets every level, mark, sheet and streak; keeps the play and difficulty */
    forget: () =>
      write((s) => {
        delete s.done;
        delete s.draw;
        delete s.build;
        delete s.lv;
        delete s.days;
      }),
  };
}

export type Progress = ReturnType<typeof createProgress>;
