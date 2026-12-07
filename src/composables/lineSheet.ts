import { computed, shallowRef, watch } from "vue";
import type { Play, Pt } from "../game/types";
import { t } from "../i18n";
import { createSheet } from "./sheet";
import { say } from "./useGame";

/** Feedback painted on the sheet */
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

/** A sheet of drawn line segments, with strokes and hints: shared by draw and reverse play */
export function createLineSheet(play: Play, rules: Rules) {
  const core = createSheet<Set<string>>({
    play,
    blank: () => new Set(),
    copy: (s) => new Set(s),
    isBlank: (s) => !s.size,
    right(s) {
      const d = rules.diff(s);
      return !d.extra.size && !d.missing.length;
    },
    restore(kept) {
      const keys = (kept as string[] | undefined) ?? [];
      return new Set(rules.tidy?.(keys) ?? keys);
    },
    keep: (s) => [...s],
    solvedText: () => t("msg.solvedSheet", { note: rules.note?.() ?? "" }),
    revealText: () => t("msg.revealSheet"),
  });
  const { sheet: mine, solved, shown } = core;

  /** a hint on show: gone once the player draws again or the sheet is replaced */
  const hinted = shallowRef<Marks | null>(null);
  watch(mine, () => (hinted.value = null));
  /** the whole answer against what is drawn: every missing piece dashed, every wrong one flagged */
  function answer(): Marks {
    if (!mine.value.size) return { ghost: rules.answer().keys };
    const d = rules.diff(mine.value);
    return { extra: d.extra, ghost: d.missing };
  }
  const marks = computed<Marks | null>(() =>
    solved.value
      ? { shift: rules.diff(mine.value).shift }
      : shown.value
        ? answer()
        : (hinted.value ??
          (rules.trace?.()
            ? { ghost: rules.answer().keys.filter((k) => !mine.value.has(k)) }
            : null)),
  );

  return {
    mine,
    marks,
    /** true once correct: the board takes no input until cleared */
    solved,
    /**
     * A new stroke: it ends a hint, and is one undo step however many pieces it draws or erases.
     * Every change is kept and checked at once, so a stroke can solve the sheet midway.
     */
    stroke() {
      hinted.value = null;
      let stepped = false;
      const change = (edit: () => void) => {
        if (!stepped) core.step();
        stepped = true;
        edit();
        core.commit();
      };
      return {
        add: (units: string[]) => change(() => units.forEach((k) => mine.value.add(k))),
        erase(key: string | null) {
          if (key) change(() => mine.value.delete(key));
        },
      };
    },
    /** the sheet as a partner left it: kept and checked, but not an undo step of this player's */
    replace(keys: string[]) {
      hinted.value = null;
      mine.value = new Set(keys);
      core.commit();
    },
    undo: core.undo,
    clear: core.clear,
    hint() {
      if (!mine.value.size) {
        hinted.value = { ghost: [rules.answer().keys[0]] };
        return say(() => t("msg.startHere"));
      }
      const d = rules.diff(mine.value);
      hinted.value = { extra: d.extra, ghost: d.missing.slice(0, 1) };
      say(() => t("msg.sheetHint", { extra: d.extra.size, missing: d.missing.length }));
    },
    reveal: core.reveal,
  };
}
