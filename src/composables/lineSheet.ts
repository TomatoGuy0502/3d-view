import { ref, shallowRef, watch } from "vue";
import { loadSave, updateSave } from "../game/storage";
import type { Play, Pt } from "../game/types";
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
  /** added to the messages of a solved or revealed sheet */
  note?: string;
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
  /** what is left to trace, on a tracing puzzle */
  const guide = (): Marks | null =>
    rules.trace?.() ? { ghost: rules.answer().keys.filter((k) => !mine.value.has(k)) } : null;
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
    markDone(cheer);
    say("答對了！按 ▶ 挑戰下一題，或按「清空」再畫一次。" + (rules.note ?? ""), "good");
  }

  watch(
    puzzle,
    () => {
      if (play.value !== name) return;
      mine.value = new Set(loadSave().draw?.[slot()] ?? []);
      history = [];
      touched();
      settle(false);
    },
    { immediate: true },
  );

  return {
    mine,
    marks,
    /** true once correct or revealed: the board takes no input until cleared */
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
      settle();
    },
    clear() {
      if (!mine.value.size) return;
      pushHistory();
      mine.value = new Set();
      touched();
      save();
      say("已清空。按「復原」可以拿回來。");
    },
    hint() {
      if (!mine.value.size) {
        marks.value = { ghost: [rules.answer().keys[0]] };
        return say("從這段虛線開始畫。");
      }
      const d = rules.diff(mine.value);
      marks.value = { extra: d.extra, ghost: d.missing.slice(0, 1) };
      say(
        `紅色是多畫的 ${d.extra.size} 段；綠色虛線是缺的其中一段（共缺 ${d.missing.length} 段）。`,
      );
    },
    reveal() {
      pushHistory();
      const a = rules.answer();
      mine.value = new Set(a.keys);
      solved.value = true;
      marks.value = { shift: a.shift };
      // not saved: looking at the answer must not count as solving it after a reload
      say("這是答案。按「清空」可以自己再畫一次。" + (rules.note ?? ""));
    },
  };
}
