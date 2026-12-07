import { ref, shallowRef, watch } from "vue";
import { loadSave, updateSave } from "../game/storage";
import type { Play, Pt } from "../game/types";
import { t } from "../i18n";
import { markDone, play, puzzle, say, slot } from "./useGame";

/** Feedback painted on the sheet; cleared as soon as the player draws again */
export interface Marks {
  /** where the solved solid sits, in board coordinates (draw play) */
  shift?: Pt;
  /** missing segments shown as dashed hints */
  ghost?: string[];
  /** segments the player drew that are not in the answer */
  extra?: Set<string>;
}

interface Rules {
  /** compare a drawing with the answer */
  diff(mine: Set<string>): { extra: Set<string>; missing: string[]; shift?: Pt };
  /** the answer as it should be drawn */
  answer(): { keys: string[]; shift?: Pt };
  /** added to the message of a solved sheet */
  note?: () => string;
  /** fixes up a saved drawing as it is loaded */
  tidy?(keys: string[]): string[];
  /** a tracing puzzle: the whole answer stays on the sheet as dashed lines to draw over */
  trace?(): boolean;
}

/** A sheet of drawn line segments with undo, saving, checking and hints: shared by draw and reverse play */
export function createLineSheet(name: Play, rules: Rules) {
  const mine = ref(new Set<string>());
  const marks = shallowRef<Marks | null>(null);
  const solved = ref(false);
  let history: string[][] = [];
  let strokeSaved = false;

  function pushHistory() {
    history.push([...mine.value]);
    if (history.length > 200) history.shift();
  }
  /** one undo step per stroke, however many pieces it draws or erases */
  function saveStroke() {
    if (strokeSaved) return;
    pushHistory();
    strokeSaved = true;
  }
  function save() {
    updateSave((s) => ((s.draw ??= {})[slot()] = [...mine.value]));
  }
  /** the answer was asked for: it stays on the sheet, as marks, until the puzzle changes or is cleared */
  let shown = false;
  /** the whole answer against what is drawn: every missing piece dashed, every wrong one flagged */
  function answer(): Marks {
    if (!mine.value.size) return { ghost: rules.answer().keys };
    const d = rules.diff(mine.value);
    return { extra: d.extra, ghost: d.missing };
  }
  /** what stays on the sheet while drawing: the shown answer, or what is left to trace */
  const guide = (): Marks | null =>
    shown
      ? answer()
      : rules.trace?.()
        ? { ghost: rules.answer().keys.filter((k) => !mine.value.has(k)) }
        : null;
  function touched() {
    marks.value = guide();
    solved.value = false;
  }

  /** called after every change: a correct sheet is accepted at once and locks until cleared */
  function settle(cheer = true) {
    if (!mine.value.size) return;
    const d = rules.diff(mine.value);
    if (d.extra.size || d.missing.length) return;
    solved.value = true;
    marks.value = { shift: d.shift };
    markDone(cheer, shown);
    say(() => t("msg.solvedSheet", { note: rules.note?.() ?? "" }), "good");
  }

  watch(
    puzzle,
    () => {
      if (play.value !== name) return;
      const saved = loadSave().draw?.[slot()] ?? [];
      mine.value = new Set(rules.tidy?.(saved) ?? saved);
      history = [];
      shown = false;
      touched();
      settle(false);
    },
    { immediate: true },
  );

  return {
    mine,
    marks,
    /** true once correct: the board takes no input until cleared */
    solved,
    /** call on pointer down: a new stroke invalidates old feedback and gets one undo step */
    beginStroke() {
      touched();
      strokeSaved = false;
    },
    endStroke() {
      save();
      settle();
      if (!solved.value) marks.value = guide();
    },
    add(units: string[]) {
      saveStroke();
      for (const k of units) mine.value.add(k);
    },
    erase(key: string | null) {
      if (!key) return;
      saveStroke();
      mine.value.delete(key);
    },
    undo() {
      const prev = history.pop();
      if (!prev) return;
      mine.value = new Set(prev);
      touched();
      save();
      // a solved state brought back was marked when first reached: keep that mark, no new cheer
      settle(false);
    },
    clear() {
      if (!mine.value.size) return;
      pushHistory();
      mine.value = new Set();
      shown = false;
      touched();
      save();
      say(() => t("msg.cleared"));
    },
    hint() {
      if (!mine.value.size) {
        marks.value = { ghost: [rules.answer().keys[0]] };
        return say(() => t("msg.startHere"));
      }
      const d = rules.diff(mine.value);
      marks.value = { extra: d.extra, ghost: d.missing.slice(0, 1) };
      say(() => t("msg.sheetHint", { extra: d.extra.size, missing: d.missing.length }));
    },
    /** shows the answer over the drawing without changing it; drawing it is still up to the player */
    reveal() {
      if (solved.value) return;
      shown = true;
      marks.value = answer();
      say(() => t("msg.revealSheet"));
    },
  };
}
