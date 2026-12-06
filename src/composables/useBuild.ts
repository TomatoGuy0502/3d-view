import { computed, ref, watch } from "vue";
import { blank, trim } from "../game/model";
import { loadSave, updateSave } from "../game/storage";
import type { Model } from "../game/types";
import { gridEdges, views } from "../game/views";
import { markDone, play, puzzle, say, slot, tool } from "./useGame";

// Build play: stack cubes on an N×N floor until the three views match
export const FLOOR = 4;
export const MAX_HEIGHT = 4;

const empty = () => blank(FLOOR, FLOOR).h;
const NO_SLOPES = blank(FLOOR, FLOOR).s;
const heights = ref(empty());
let history: number[][][] = [];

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

function pushHistory() {
  history.push(heights.value.map((c) => c.slice()));
  if (history.length > 200) history.shift();
}
function save() {
  updateSave((s) => ((s.build ??= {})[slot()] = heights.value));
}

watch(
  puzzle,
  () => {
    if (play.value !== "build") return;
    heights.value = loadSave().build?.[slot()] ?? empty();
    history = [];
  },
  { immediate: true },
);

/** add a cube to column (x,y), or take one off with the eraser tool */
function tap(x: number, y: number) {
  const h = heights.value[x][y];
  if (tool.value === "erase") {
    if (!h) return;
    pushHistory();
    heights.value[x][y]--;
  } else {
    if (h >= MAX_HEIGHT) return say(`一疊最多 ${MAX_HEIGHT} 塊。`, "bad");
    pushHistory();
    heights.value[x][y]++;
  }
  save();
}
function undo() {
  const prev = history.pop();
  if (!prev) return;
  heights.value = prev;
  save();
}
function clear() {
  if (!built.value) return;
  pushHistory();
  heights.value = empty();
  save();
  say("已清空。按「復原」可以拿回來。");
}
function hint() {
  const names = ["上視圖", "前視圖", "右視圖"];
  const ok = names.filter((_, i) => matches.value[i]);
  const bad = names.filter((_, i) => !matches.value[i]);
  if (!bad.length) say("三個視圖都對了，按「對答案」。", "good");
  else
    say(`還不一樣：${bad.join("、")}。` + (ok.length ? `已經對了：${ok.join("、")}。` : ""), "bad");
}
function check() {
  if (!built.value) return say("還沒放積木，先點地板放幾塊。", "bad");
  if (!matches.value.every(Boolean)) return hint();
  markDone();
  say("答對了！按 ▶ 挑戰下一題。", "good");
}
function reveal() {
  pushHistory();
  const h = empty();
  puzzle.value.h.forEach((col, x) => col.forEach((v, y) => (h[x][y] = v)));
  heights.value = h;
  save();
  say("這是答案。按「清空」可以自己再堆一次。");
}

export const useBuild = () => ({ model, built, matches, tap, undo, clear, check, hint, reveal });
