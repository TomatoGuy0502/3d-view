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
  function save() {
    updateSave((s) => ((s.draw ??= {})[slot()] = [...mine.value]));
  }
  function touched() {
    marks.value = null;
    solved.value = false;
  }

  watch(
    puzzle,
    () => {
      if (play.value !== name) return;
      mine.value = new Set(loadSave().draw?.[slot()] ?? []);
      history = [];
      touched();
    },
    { immediate: true },
  );

  return {
    mine,
    marks,
    solved,
    /** call on pointer down: a new stroke invalidates old feedback and gets one undo step */
    beginStroke() {
      touched();
      strokeSaved = false;
    },
    endStroke: save,
    add(units: string[]) {
      pushHistory();
      for (const k of units) mine.value.add(k);
    },
    erase(key: string | null) {
      if (!key) return;
      if (!strokeSaved) {
        pushHistory();
        strokeSaved = true;
      }
      mine.value.delete(key);
    },
    undo() {
      const prev = history.pop();
      if (!prev) return;
      mine.value = new Set(prev);
      touched();
      save();
    },
    clear() {
      if (!mine.value.size) return;
      pushHistory();
      mine.value = new Set();
      touched();
      save();
      say("已清空。按「復原」可以拿回來。");
    },
    check() {
      if (!mine.value.size) return say("還是空的，先畫幾條線再對答案。", "bad");
      const d = rules.diff(mine.value);
      if (!d.extra.size && !d.missing.length) {
        solved.value = true;
        marks.value = { shift: d.shift };
        markDone();
        say("答對了！按 ▶ 挑戰下一題。", "good");
      } else {
        marks.value = null;
        const parts = [];
        if (d.missing.length) parts.push(`還少 ${d.missing.length} 段線`);
        if (d.extra.size) parts.push(`多了 ${d.extra.size} 段線`);
        say("還沒對。" + parts.join("，") + "。卡住可以按「提示」。", "bad");
      }
    },
    hint() {
      if (!mine.value.size) {
        marks.value = { ghost: [rules.answer().keys[0]] };
        return say("從這段虛線開始畫。");
      }
      const d = rules.diff(mine.value);
      marks.value = { extra: d.extra, ghost: d.missing.slice(0, 1) };
      if (!d.extra.size && !d.missing.length) say("線都對了，按「對答案」。", "good");
      else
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
      say("這是答案。按「清空」可以自己再畫一次。");
      save();
    },
  };
}
