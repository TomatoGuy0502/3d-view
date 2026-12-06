import { computed, ref, watch } from "vue";
import { blank, trim } from "../game/model";
import { loadSave, updateSave } from "../game/storage";
import type { Model } from "../game/types";
import { gridEdges, views } from "../game/views";
import { level, markDone, play, puzzle, say, slot, tool } from "./useGame";

// Build play: stack cubes on an N×N floor until the three views match
export const FLOOR = 4;
export const MAX_HEIGHT = 4;

const empty = () => blank(FLOOR, FLOOR).h;
const NO_SLOPES = blank(FLOOR, FLOOR).s;
const heights = ref(empty());
let history: number[][][] = [];
/** true once correct or revealed: the floor takes no input until cleared */
const solved = ref(false);
/** the cube that was just put down, so the board can animate it */
const dropped = ref<{ x: number; y: number; z: number } | null>(null);

const model = computed<Model>(() => ({ W: FLOOR, D: FLOOR, h: heights.value, s: NO_SLOPES }));
/** what was built, wherever on the floor it stands */
const built = computed(() => trim(model.value));

const sigs = (m: Model) => {
  const v = views(m);
  return [v.top, v.front, v.side].map((g) => gridEdges(g).sig);
};
/** which of top / front / right view already match the puzzle */
const matches = computed(() => {
  const want = sigs(puzzle.value);
  const got = built.value ? sigs(built.value) : [];
  return want.map((s, i) => s === got[i]);
});

/** the first puzzle shows how it is done: the cubes each tile still needs */
const guide = computed(() => {
  const out: { x: number; y: number; need: number }[] = [];
  if (level.value !== 1 || solved.value) return out;
  puzzle.value.h.forEach((col, x) =>
    col.forEach((want, y) => {
      const need = want - heights.value[x][y];
      if (need > 0) out.push({ x, y, need });
    }),
  );
  return out;
});

function pushHistory() {
  history.push(heights.value.map((c) => c.slice()));
  if (history.length > 200) history.shift();
}
function save() {
  updateSave((s) => ((s.build ??= {})[slot()] = heights.value));
}

/** called after every change: a correct build is accepted at once and locks until cleared */
function settle(cheer = true) {
  solved.value = matches.value.every(Boolean);
  if (!solved.value) return;
  markDone(cheer);
  say("答對了！按 ▶ 挑戰下一題，或按「清空」再堆一次。拖曳可以旋轉，點兩下還原。", "good");
}

watch(
  puzzle,
  () => {
    if (play.value !== "build") return;
    heights.value = loadSave().build?.[slot()] ?? empty();
    history = [];
    dropped.value = null;
    settle(false);
  },
  { immediate: true },
);

/** add a cube to column (x,y), or take one off (eraser tool, or `remove` for a right click) */
function tap(x: number, y: number, remove = tool.value === "erase") {
  if (solved.value) return;
  const h = heights.value[x][y];
  if (remove) {
    if (!h) return;
    pushHistory();
    heights.value[x][y]--;
  } else {
    if (h >= MAX_HEIGHT) return say(`一疊最多 ${MAX_HEIGHT} 塊。`, "bad");
    pushHistory();
    heights.value[x][y]++;
    dropped.value = { x, y, z: h };
  }
  save();
  settle();
}
function undo() {
  const prev = history.pop();
  if (!prev) return;
  heights.value = prev;
  dropped.value = null;
  save();
  settle();
}
function clear() {
  if (!built.value) return;
  pushHistory();
  heights.value = empty();
  solved.value = false;
  save();
  say("已清空。按「復原」可以拿回來。");
}
function hint() {
  if (!built.value) return say("先點地板放幾塊積木。");
  const names = ["上視圖", "前視圖", "右視圖"];
  const ok = names.filter((_, i) => matches.value[i]);
  const bad = names.filter((_, i) => !matches.value[i]);
  say(`還不一樣：${bad.join("、")}。` + (ok.length ? `已經對了：${ok.join("、")}。` : ""), "bad");
}
function reveal() {
  pushHistory();
  const h = empty();
  puzzle.value.h.forEach((col, x) => col.forEach((v, y) => (h[x][y] = v)));
  heights.value = h;
  dropped.value = null;
  solved.value = true; // not saved: looking at the answer must not count as solving it after a reload
  say("這是答案。按「清空」可以自己再堆一次。拖曳可以旋轉，點兩下還原。");
}

export const useBuild = () => ({
  model,
  built,
  matches,
  solved,
  dropped,
  guide,
  tap,
  undo,
  clear,
  hint,
  reveal,
});
