import type { Mode } from "./types";

export interface Save {
  mode?: Mode;
  /** current level per mode */
  lv?: Partial<Record<Mode, number>>;
  /** solved slots, keyed "mode:level" */
  done?: Record<string, 1>;
  /** drawing per slot */
  draw?: Record<string, string[]>;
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
