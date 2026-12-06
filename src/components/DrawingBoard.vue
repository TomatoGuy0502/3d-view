<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { svgPoint } from "../composables/svgPoint";
import { useDrawing } from "../composables/useDrawing";
import { useGame } from "../composables/useGame";
import { C, KX, MY, nearestDot, toScreen } from "../game/board";
import { segEnds, unitsBetween } from "../game/lattice";
import type { Pt } from "../game/types";

const { sol, tool } = useGame();
const { mine, solved, marks, beginStroke, endStroke, drawLine, eraseAt } = useDrawing();

const PAD = 0.5;
const VIEW_BOX = `${-PAD} ${-PAD} ${KX * C + PAD * 2} ${MY / 2 + PAD * 2}`;
let DOTS = "";
for (let k = 0; k <= KX; k++) for (let m = k % 2; m <= MY; m += 2) DOTS += `M${k * C} ${m / 2}h0`;
const LEGEND = [
  ["前", C * 0.42, 0.62],
  ["右", C * 1.58, 0.62],
  ["上", C, -0.62],
] as const;

const svg = useTemplateRef("svg");
/** the line being dragged; `to` is null while still on the start dot */
const drag = ref<{ from: Pt; to: Pt | null; ok: boolean } | null>(null);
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
  const [x2, y2] = d.to ? toScreen(...d.to) : [x1, y1];
  return { x1, y1, x2, y2, ok: d.ok, moved: !!d.to };
});

function down(ev: PointerEvent) {
  if (solved.value) return;
  svg.value!.setPointerCapture(ev.pointerId);
  const [x, y] = svgPoint(svg.value!, ev);
  beginStroke();
  if (tool.value === "erase" || ev.button === 2) {
    // right button always erases
    erasing.value = true;
    eraseAt(x, y);
  } else drag.value = { from: nearestDot(x, y), to: null, ok: false };
}
function move(ev: PointerEvent) {
  const [x, y] = svgPoint(svg.value!, ev);
  if (erasing.value) return eraseAt(x, y);
  const d = drag.value;
  if (!d) return;
  const to = nearestDot(x, y);
  d.to = to[0] === d.from[0] && to[1] === d.from[1] ? null : to;
  d.ok = !!d.to && !!unitsBetween(d.from, d.to);
}
function up(ev: PointerEvent) {
  move(ev); // the release point counts even if no move event preceded it
  const d = drag.value;
  if (!d && !erasing.value) return;
  if (d?.to) drawLine(d.from, d.to);
  cancel();
  endStroke();
}
function cancel() {
  drag.value = null;
  erasing.value = false;
}
</script>

<template>
  <svg
    ref="svg"
    :viewBox="VIEW_BOX"
    class="canvas"
    :class="{ erase: tool === 'erase', locked: solved }"
    role="application"
    aria-label="等角點陣畫板"
    @pointerdown.prevent="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="cancel"
    @contextmenu.prevent
  >
    <polygon
      v-for="(f, i) in faces"
      :key="i"
      :points="f.points"
      :fill="`var(--${f.type})`"
      :stroke="`var(--${f.type})`"
      stroke-width=".02"
    />
    <path :d="DOTS" stroke="var(--dot)" stroke-width=".1" stroke-linecap="round" fill="none" />
    <!-- axes legend: its corner and three ends sit exactly on dots (corner = dot k1, m MY−1) -->
    <g :transform="`translate(0,${MY / 2 - 1})`">
      <path
        :d="`M${C} .5 L0 0 M${C} .5 L${2 * C} 0 M${C} .5 V-.5`"
        stroke="var(--muted)"
        stroke-width=".04"
        fill="none"
      />
      <text v-for="[s, x, y] in LEGEND" :key="s" :x="x" :y="y" text-anchor="middle">{{ s }}</text>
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
      :x1="l.x1"
      :y1="l.y1"
      :x2="l.x2"
      :y2="l.y2"
      :stroke="l.bad ? 'var(--bad)' : 'var(--ink)'"
      stroke-width=".085"
      stroke-linecap="round"
    />
    <template v-if="dragLine">
      <line
        v-if="dragLine.moved"
        :x1="dragLine.x1"
        :y1="dragLine.y1"
        :x2="dragLine.x2"
        :y2="dragLine.y2"
        :stroke="dragLine.ok ? 'var(--ink)' : 'var(--bad)'"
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
  cursor: default;
}
text {
  font-family: var(--font-body);
  font-size: 0.34px;
  fill: var(--muted);
}
</style>
