import { ref, type Ref, watch } from "vue";
import type { Play } from "../game/types";
import { t } from "../i18n";
import { markDone, place, play, progress, puzzle, say } from "./useGame";

/** What one play's sheet is: everything else about a sheet is the same in every play */
export interface SheetRules<T> {
  play: Play;
  /** an empty sheet */
  blank(): T;
  copy(sheet: T): T;
  isBlank(sheet: T): boolean;
  /** whether the sheet is the answer */
  right(sheet: T): boolean;
  /** a kept sheet as it is loaded (undefined: none was kept) */
  restore(kept: unknown): T;
  /** the sheet in the form it is kept */
  keep(sheet: T): string[] | number[][];
  solvedText: () => string;
  revealText: () => string;
}

/**
 * The player's answer to the puzzle on screen: undo, keeping it, the solved check and the shown
 * answer. It reloads itself whenever its play gets a new puzzle.
 */
export function createSheet<T>(rules: SheetRules<T>) {
  const sheet = ref(rules.blank()) as Ref<T>;
  /** true once right: the board takes no input until cleared */
  const solved = ref(false);
  /** the answer was asked for: it stays on show until the puzzle changes or the sheet is cleared */
  const shown = ref(false);
  let history: T[] = [];

  const keep = () => progress.keepSheet(place(), rules.keep(sheet.value));
  /** `cheer` is false when a solved sheet is only loaded or brought back: it keeps its mark */
  function settle(cheer: boolean) {
    solved.value = !rules.isBlank(sheet.value) && rules.right(sheet.value);
    if (!solved.value) return;
    say(rules.solvedText, "good");
    // after the message: finishing the last daily puzzle of a day says so instead
    markDone(cheer, shown.value);
  }

  watch(
    puzzle,
    () => {
      // before the game starts there is no puzzle to load
      if (play.value !== rules.play || !puzzle.value) return;
      sheet.value = rules.restore(progress.sheet(place()));
      history = [];
      shown.value = false;
      settle(false);
    },
    { immediate: true },
  );

  /** before a change: the sheet as it was becomes one undo step */
  function step() {
    history.push(rules.copy(sheet.value));
    if (history.length > 200) history.shift();
  }
  /** after a change: keep the sheet and check it */
  const commit = () => {
    keep();
    settle(true);
  };
  const undo = () => {
    const prev = history.pop();
    if (!prev) return;
    sheet.value = prev;
    keep();
    // a solved state brought back was marked when first reached
    settle(false);
  };
  const clear = () => {
    if (rules.isBlank(sheet.value)) return;
    step();
    sheet.value = rules.blank();
    shown.value = false;
    solved.value = false;
    keep();
    say(() => t("msg.cleared"));
  };
  /** shows the answer without changing the sheet; finishing it is still up to the player */
  const reveal = () => {
    if (solved.value) return;
    shown.value = true;
    say(rules.revealText);
  };

  return { sheet, solved, shown, step, commit, undo, clear, reveal };
}
