import { computed, ref, watch } from "vue";
import { blank, trim } from "../game/model";
import type { Model } from "../game/types";
import { gridEdges, views } from "../game/views";
import { t } from "../i18n";
import { createSheet } from "./sheet";
import { puzzle, say, tool, tutorial } from "./useGame";
import { buzz } from "./useHaptics";

// Build play: stack cubes on an N×N floor until the three views match
export const FLOOR = 4;
export const MAX_HEIGHT = 4;

const empty = () => blank(FLOOR, FLOOR).h;
const NO_SLOPES = blank(FLOOR, FLOOR).s;
const floor = (h: number[][]): Model => ({ W: FLOOR, D: FLOOR, h, s: NO_SLOPES });
const sigs = (m: Model) => {
  const v = views(m);
  return [v.top, v.front, v.side].map((g) => gridEdges(g).sig);
};
/** which of top / front / right view of what stands on the floor match the puzzle */
function matching(h: number[][]) {
  const b = trim(floor(h));
  const got = b ? sigs(b) : [];
  return sigs(puzzle.value).map((s, i) => s === got[i]);
}

const core = createSheet<number[][]>({
  play: "build",
  blank: empty,
  copy: (h) => h.map((c) => c.slice()),
  isBlank: (h) => !trim(floor(h)),
  right: (h) => matching(h).every(Boolean),
  restore: (kept) => (kept as number[][] | undefined) ?? empty(),
  keep: (h) => h,
  solvedText: () => t("msg.solvedBuild"),
  revealText: () => t("msg.revealBuild"),
});
const { sheet: heights, solved, shown } = core;
/** the cube that was just put down, so the board can animate it */
const dropped = ref<{ x: number; y: number; z: number } | null>(null);
// a floor loaded, cleared or brought back by undo has no cube falling onto it
watch(heights, () => (dropped.value = null));

const model = computed(() => floor(heights.value));
/** what was built, wherever on the floor it stands */
const built = computed(() => trim(model.value));
const matches = computed(() => matching(heights.value));

/**
 * The cubes each tile still needs: on the first puzzle, which shows how it is done, and once the
 * answer is shown. A shown answer also counts the cubes to take off, as negative numbers.
 * shortcut: the answer always stands in the floor's front left corner, so a correct stack built
 * elsewhere is counted as wrong; line the answer up with the stack if that confuses players.
 */
const guide = computed(() => {
  const out: { x: number; y: number; need: number }[] = [];
  if ((!tutorial.value && !shown.value) || solved.value) return out;
  heights.value.forEach((col, x) =>
    col.forEach((have, y) => {
      const need = (puzzle.value.h[x]?.[y] ?? 0) - have;
      if (need > 0 || (shown.value && need < 0)) out.push({ x, y, need });
    }),
  );
  return out;
});

/** add a cube to column (x,y), or take one off (eraser tool, or `remove` for a right click) */
function tap(x: number, y: number, remove = tool.value === "erase") {
  if (solved.value) return;
  const h = heights.value[x][y];
  if (remove) {
    if (!h) return;
    core.step();
    heights.value[x][y]--;
  } else {
    if (h >= MAX_HEIGHT) return say(() => t("msg.maxHeight", { n: MAX_HEIGHT }), "bad");
    core.step();
    heights.value[x][y]++;
    dropped.value = { x, y, z: h };
    buzz();
  }
  core.commit();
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
export const useBuild = () => ({
  model,
  built,
  matches,
  solved,
  dropped,
  guide,
  tap,
  undo: core.undo,
  clear: core.clear,
  hint,
  reveal: core.reveal,
});
