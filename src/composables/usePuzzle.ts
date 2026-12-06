import { ref, shallowRef } from "vue";
import { centred, diff, segmentNear } from "../game/board";
import { generate } from "../game/generate";
import { isoSolve } from "../game/iso";
import { unitsBetween } from "../game/lattice";
import { loadSave, updateSave } from "../game/storage";
import type { IsoSolution, Mode, Model, Pt } from "../game/types";

export type Tool = "draw" | "erase";
export type MessageKind = "" | "good" | "bad";

/** Feedback painted on the board; cleared as soon as the player draws again */
export interface Marks {
  /** where the solved solid sits, in board coordinates */
  shift?: Pt;
  /** missing segments shown as dashed hints */
  ghost?: string[];
  /** segments the player drew that are not in the answer */
  extra?: Set<string>;
}

const INTRO = "在兩個點之間拖曳畫線。畫在畫板哪個位置都可以。";

// One game per page: state lives at module level so every component shares it.
const mode = ref<Mode>("cube");
const level = ref(1);
const puzzle = shallowRef<Model>(undefined!);
const sol = shallowRef<IsoSolution>(undefined!);
const mine = ref(new Set<string>());
const tool = ref<Tool>("draw");
const solved = ref(false);
const done = ref(false);
const marks = shallowRef<Marks | null>(null);
const message = ref<{ text: string; kind: MessageKind }>({ text: INTRO, kind: "" });
let history: string[][] = [];
let strokeSaved = false;

const slot = () => mode.value + ":" + level.value;
const savedLevel = (md: Mode) => loadSave().lv?.[md] ?? 1;

function say(text: string, kind: MessageKind = "") {
  message.value = { text, kind };
}
function pushHistory() {
  history.push([...mine.value]);
  if (history.length > 200) history.shift();
}
function saveDrawing() {
  updateSave((s) => ((s.draw ??= {})[slot()] = [...mine.value]));
}
function touched() {
  marks.value = null;
  solved.value = false;
}

function load(md: Mode, n: number) {
  mode.value = md;
  level.value = Math.max(1, n);
  puzzle.value = generate(md, level.value);
  sol.value = isoSolve(puzzle.value)!; // generate only returns shapes isoSolve can draw
  const s = loadSave();
  mine.value = new Set(s.draw?.[slot()] ?? []);
  done.value = !!s.done?.[slot()];
  history = [];
  touched();
  updateSave((sv) => {
    sv.mode = md;
    (sv.lv ??= {})[md] = level.value;
  });
  say(INTRO);
}

/** call on pointer down: a new stroke invalidates old feedback and gets one undo step */
function beginStroke() {
  touched();
  strokeSaved = false;
}
function endStroke() {
  saveDrawing();
}
/** false when from→to is not along a drawable direction */
function drawLine(from: Pt, to: Pt): boolean {
  const units = unitsBetween(from, to);
  if (!units) {
    say("這個方向畫不出來。線要沿著點陣的三個方向，或斜坡的兩個斜向。", "bad");
    return false;
  }
  pushHistory();
  for (const k of units) mine.value.add(k);
  return true;
}
function eraseAt(x: number, y: number) {
  const hit = segmentNear(mine.value, x, y);
  if (!hit) return;
  if (!strokeSaved) {
    pushHistory();
    strokeSaved = true;
  }
  mine.value.delete(hit);
}

function undo() {
  const prev = history.pop();
  if (!prev) return;
  mine.value = new Set(prev);
  touched();
  saveDrawing();
}
function clear() {
  if (!mine.value.size) return;
  pushHistory();
  mine.value = new Set();
  touched();
  saveDrawing();
  say("已清空。按「復原」可以拿回來。");
}

function check() {
  if (!mine.value.size) return say("畫板還是空的，先畫幾條線再對答案。", "bad");
  const d = diff(sol.value.segs, mine.value);
  if (!d.extra.size && !d.missing.length) {
    solved.value = true;
    done.value = true;
    marks.value = { shift: d.shift };
    updateSave((s) => ((s.done ??= {})[slot()] = 1));
    say("答對了！按 ▶ 挑戰下一題。", "good");
  } else {
    marks.value = null;
    const parts = [];
    if (d.missing.length) parts.push(`還少 ${d.missing.length} 段線`);
    if (d.extra.size) parts.push(`多了 ${d.extra.size} 段線`);
    say("還沒對。" + parts.join("，") + "。卡住可以按「提示」。", "bad");
  }
}
function hint() {
  if (!mine.value.size) {
    marks.value = { ghost: [centred(sol.value.segs).keys[0]] };
    return say("從這段虛線開始畫。");
  }
  const d = diff(sol.value.segs, mine.value);
  marks.value = { extra: d.extra, ghost: d.missing.slice(0, 1) };
  if (!d.extra.size && !d.missing.length) say("線都對了，按「對答案」。", "good");
  else
    say(`紅色是多畫的 ${d.extra.size} 段；綠色虛線是缺的其中一段（共缺 ${d.missing.length} 段）。`);
}
function reveal() {
  pushHistory();
  const c = centred(sol.value.segs);
  mine.value = new Set(c.keys);
  solved.value = true;
  marks.value = { shift: c.shift };
  say("這是答案。按「清空」可以自己再畫一次。");
  saveDrawing();
}

load(loadSave().mode === "slope" ? "slope" : "cube", savedLevel(loadSave().mode ?? "cube"));

export function usePuzzle() {
  return {
    mode,
    level,
    puzzle,
    sol,
    mine,
    tool,
    solved,
    done,
    marks,
    message,
    say,
    setMode: (md: Mode) => load(md, savedLevel(md)),
    prevLevel: () => load(mode.value, level.value - 1),
    nextLevel: () => load(mode.value, level.value + 1),
    beginStroke,
    endStroke,
    drawLine,
    eraseAt,
    undo,
    clear,
    check,
    hint,
    reveal,
  };
}
