import { computed, ref, watch } from "vue";
import { blank, trim } from "../game/model";
import { loadSave, updateSave } from "../game/storage";
import type { Model } from "../game/types";
import { gridEdges, views } from "../game/views";
import { t } from "../i18n";
import { level, markDone, play, puzzle, say, slot, tool } from "./useGame";
import { buzz } from "./useHaptics";

// Build play: stack cubes on an N×N floor until the three views match
export const FLOOR = 4;
export const MAX_HEIGHT = 4;

const empty = () => blank(FLOOR, FLOOR).h;
const NO_SLOPES = blank(FLOOR, FLOOR).s;
const heights = ref(empty());
let history: number[][][] = [];
/** true once correct: the floor takes no input until cleared */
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

/** the answer was asked for: it stays on the floor, as numbers, until the puzzle changes or is cleared */
const shown = ref(false);
/**
 * The cubes each tile still needs: on the first puzzle, which shows how it is done, and once the
 * answer is shown. A shown answer also counts the cubes to take off, as negative numbers.
 * shortcut: the answer always stands in the floor's front left corner, so a correct stack built
 * elsewhere is counted as wrong; line the answer up with the stack if that confuses players.
 */
const guide = computed(() => {
  const out: { x: number; y: number; need: number }[] = [];
  if ((level.value !== 1 && !shown.value) || solved.value) return out;
  heights.value.forEach((col, x) =>
    col.forEach((have, y) => {
      const need = (puzzle.value.h[x]?.[y] ?? 0) - have;
      if (need > 0 || (shown.value && need < 0)) out.push({ x, y, need });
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
  markDone(cheer, shown.value);
  say(() => t("msg.solvedBuild"), "good");
}

watch(
  puzzle,
  () => {
    if (play.value !== "build") return;
    heights.value = loadSave().build?.[slot()] ?? empty();
    history = [];
    shown.value = false;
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
    if (h >= MAX_HEIGHT) return say(() => t("msg.maxHeight", { n: MAX_HEIGHT }), "bad");
    pushHistory();
    heights.value[x][y]++;
    dropped.value = { x, y, z: h };
    buzz();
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
  // a solved state brought back was marked when first reached: keep that mark, no new cheer
  settle(false);
}
function clear() {
  if (!built.value) return;
  pushHistory();
  heights.value = empty();
  shown.value = false;
  solved.value = false;
  save();
  say(() => t("msg.cleared"));
}
function hint() {
  if (!built.value) return say(() => t("msg.placeFirst"));
  const names = ["top", "front", "side"] as const;
  const ok = names.filter((_, i) => matches.value[i]);
  const bad = names.filter((_, i) => !matches.value[i]);
  const list = (a: readonly string[]) => a.map((n) => t(`view.${n}`)).join(t("msg.sep"));
  say(
    () =>
      t("msg.stillDifferent", { views: list(bad) }) +
      (ok.length ? t("msg.alreadyRight", { views: list(ok) }) : ""),
    "bad",
  );
}
/** shows the answer on the floor without touching the stacks; building it is still up to the player */
function reveal() {
  if (solved.value) return;
  shown.value = true;
  say(() => t("msg.revealBuild"));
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
