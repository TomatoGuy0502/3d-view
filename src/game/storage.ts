import type { Mode, Play } from "./types";

/** 1 = solved alone, 2 = finished with the answer shown */
export type Solved = 1 | 2;

export interface Save {
  play?: Play;
  mode?: Mode;
  /** current level per mode */
  lv?: Partial<Record<Mode, number>>;
  /** solved slots, keyed "mode:level" for draw play, "play@mode:level" otherwise */
  done?: Record<string, Solved>;
  /** drawn lines per slot (draw and reverse play) */
  draw?: Record<string, string[]>;
  /** stacked heights per slot (build play) */
  build?: Record<string, number[][]>;
}

const KEY = "iso-puzzle-2";

export function loadSave(): Save {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Save;
  } catch {
    return {};
  }
}

export function updateSave(change: (s: Save) => void): void {
  const s = loadSave();
  change(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // storage full or blocked: the game still works, it just forgets
  }
}
