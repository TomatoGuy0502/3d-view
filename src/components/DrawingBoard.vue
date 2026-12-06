<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import { svgPoint } from "../composables/svgPoint";
import { useDrawing } from "../composables/useDrawing";
import { useGame } from "../composables/useGame";
import { buzz } from "../composables/useHaptics";
import { useSpin } from "../composables/useSpin";
import { C, KX, MY, nearestDot, toScreen } from "../game/board";
import { segEnds, unitsBetween } from "../game/lattice";
import { maxTh } from "../game/model";
import { solidFaces } from "../game/solid";
import type { Pt } from "../game/types";
import { t } from "../i18n";

const { sol, tool, puzzle, mode } = useGame();
const { mine, solved, marks, beginStroke, endStroke, drawLine, eraseAt } = useDrawing();

const PAD = 0.5;
const VIEW_BOX = `${-PAD} ${-PAD} ${KX * C + PAD * 2} ${MY / 2 + PAD * 2}`;
let DOTS = "";
for (let k = 0; k <= KX; k++) for (let m = k % 2; m <= MY; m += 2) DOTS += `M${k * C} ${m / 2}h0`;
const LEGEND = [
  ["front", C * 0.42, 0.62],
  ["right", C * 1.58, 0.62],
  ["top", C, -0.62],
] as const;

const svg = useTemplateRef("svg");
/** the stroke in progress: a line is drawn from the last dot passed to each next one, (x,y) is the pointer */
const drag = ref<{ from: Pt; x: number; y: number } | null>(null);
/** how close the pointer must pass to a dot; a slope line runs 0.5 from the dots beside it */
const reach = computed(() => (mode.value === "slope" ? 0.3 : 0.45));
const erasing = ref(false);

const ends = (key: string) => {
  const [p, q] = segEnds(key);
  const [x1, y1] = toScreen(...p);
  const [x2, y2] = toScreen(...q);
  return { x1, y1, x2, y2 };
};
const lines = computed(() =>
  [...mine.value].map((key) => ({ key, bad: !!marks.value?.extra?.has(key), ...ends(key) })),
);
const ghosts = computed(() => (marks.value?.ghost ?? []).map((key) => ({ key, ...ends(key) })));
/** shaded solid under the lines once solved */
const faces = computed(() => {
  const shift = solved.value && marks.value?.shift;
  if (!shift) return [];
  return sol.value.faces.map((f) => ({
    type: f.type,
    points: f.pts.map((p) => toScreen(p[0] + shift[0], p[1] + shift[1]).join(",")).join(" "),
  }));
});
const dragLine = computed(() => {
  const d = drag.value;
  if (!d) return null;
  const [x1, y1] = toScreen(...d.from);
  return { x1, y1, x2: d.x, y2: d.y };
});

// Once solved, dragging turns the solid: it slides from where it was drawn to the middle of the board
const { spun, reset, grab, drag: spin, release, key, lens } = useSpin();
// a new puzzle, an undo or a clear replaces the marks: back to the drawing at once
watch(marks, reset);

const solid = computed(() => solidFaces(puzzle.value));
/** the turned solid, far faces first */
const spunFaces = computed(() => {
  const shift = marks.value?.shift;
  if (!spun.value || !shift) return [];
  const m = puzzle.value;
  const c = [m.W / 2, m.D / 2, maxTh(m) / 2];
  const { depth, xy } = lens(c, toScreen(c[0] - c[2] + shift[0], c[1] + c[2] + shift[1]), [
    (KX * C) / 2,
    MY / 4,
  ]);
  const at = (p: number[]) => xy(p).join(" ");
  return solid.value
    .filter((f) => depth(f.n) > 1e-6)
    .sort((p, q) => depth(p.cell) - depth(q.cell))
    .map((f) => ({
      type: f.type,
      points: f.pts.map(at).join(" "),
      lines: f.lines.map(([p, q]) => `M${at(p)}L${at(q)}`).join(""),
    }));
});

function down(ev: PointerEvent) {
  svg.value!.setPointerCapture(ev.pointerId);
  if (solved.value) return grab(ev);
  const [x, y] = svgPoint(svg.value!, ev);
  beginStroke();
  if (tool.value === "erase" || ev.button === 2) {
    // right button always erases
    erasing.value = true;
    eraseAt(x, y);
  } else drag.value = { from: nearestDot(x, y), x, y };
}
function move(ev: PointerEvent) {
  if (spin(ev)) return;
  const [x, y] = svgPoint(svg.value!, ev);
  if (erasing.value) return eraseAt(x, y);
  const d = drag.value;
  if (!d) return;
  d.x = x;
  d.y = y;
  const to = nearestDot(x, y);
  const [tx, ty] = toScreen(...to);
  if (Math.hypot(tx - x, ty - y) > reach.value || !unitsBetween(d.from, to)) return;
  // drawn as soon as the dot is reached; the stroke goes on from there
  drawLine(d.from, to);
  buzz();
  d.from = to;
  endStroke();
  if (solved.value) cancel();
}
function up(ev: PointerEvent) {
  move(ev); // the release point counts even if no move event preceded it
  const stroke = drag.value || erasing.value;
  cancel(); // also lets go of a turn
  if (stroke) endStroke();
}
function cancel() {
  release();
  drag.value = null;
  erasing.value = false;
}
</script>

<template>
  <svg
    ref="svg"
    :viewBox="VIEW_BOX"
    class="canvas"
    :class="{ erase: tool === 'erase', locked: solved, spun }"
    role="application"
    :aria-label="t(solved ? 'aria.solidSpin' : 'aria.dotBoard')"
    :tabindex="solved ? 0 : -1"
    @keydown="solved && key($event)"
    @pointerdown.prevent="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="cancel"
    @contextmenu.prevent
  >
    <polygon
      v-for="(f, i) in spun ? [] : faces"
      :key="i"
      :points="f.points"
      :fill="`var(--${f.type})`"
      :stroke="`var(--${f.type})`"
      stroke-width=".02"
    />
    <path
      class="flat"
      :d="DOTS"
      stroke="var(--dot)"
      stroke-width=".1"
      stroke-linecap="round"
      fill="none"
    />
    <!-- axes legend: its corner and three ends sit exactly on dots (corner = dot k1, m MY−1) -->
    <g class="flat" :transform="`translate(0,${MY / 2 - 1})`">
      <path
        :d="`M${C} .5 L0 0 M${C} .5 L${2 * C} 0 M${C} .5 V-.5`"
        stroke="var(--muted)"
        stroke-width=".04"
        fill="none"
      />
      <text v-for="[s, x, y] in LEGEND" :key="s" :x="x" :y="y" text-anchor="middle">
        {{ t(`face.${s}`) }}
      </text>
    </g>
    <line
      v-for="g in ghosts"
      :key="g.key"
      :x1="g.x1"
      :y1="g.y1"
      :x2="g.x2"
      :y2="g.y2"
      stroke="var(--good)"
      stroke-width=".07"
      stroke-linecap="round"
      stroke-dasharray=".12 .14"
    />
    <line
      v-for="l in lines"
      :key="l.key"
      class="flat"
      :x1="l.x1"
      :y1="l.y1"
      :x2="l.x2"
      :y2="l.y2"
      :stroke="l.bad ? 'var(--bad)' : 'var(--ink)'"
      stroke-width=".085"
      stroke-linecap="round"
    />
    <template v-for="(f, i) in spunFaces" :key="i">
      <polygon
        :points="f.points"
        :fill="`var(--${f.type})`"
        :stroke="`var(--${f.type})`"
        stroke-width=".02"
      />
      <path :d="f.lines" stroke="var(--ink)" stroke-width=".085" stroke-linecap="round" />
    </template>
    <template v-if="dragLine">
      <line
        :x1="dragLine.x1"
        :y1="dragLine.y1"
        :x2="dragLine.x2"
        :y2="dragLine.y2"
        stroke="var(--ink)"
        stroke-width=".085"
        stroke-linecap="round"
        opacity=".75"
      />
      <circle :cx="dragLine.x1" :cy="dragLine.y1" r=".14" fill="var(--accent)" />
    </template>
  </svg>
</template>

<style scoped>
svg {
  touch-action: none;
  cursor: crosshair;
  user-select: none;
  -webkit-user-select: none;
}
svg.erase {
  cursor: cell;
}
svg.locked {
  cursor: grab;
}
svg.locked:active {
  cursor: grabbing;
}
/* what only holds from the board's own angle fades away while the solid is turned */
.flat {
  transition: opacity 0.25s;
}
.spun .flat {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .flat {
    transition: none;
  }
}
text {
  font-family: var(--font-body);
  font-size: 0.34px;
  fill: var(--muted);
}
</style>
