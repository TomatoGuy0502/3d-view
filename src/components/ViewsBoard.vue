<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { svgPoint } from "../composables/svgPoint";
import { useGame } from "../composables/useGame";
import { useReverse } from "../composables/useReverse";
import { useStroke } from "../composables/useStroke";
import type { Pt } from "../game/types";
import {
  parseViewSeg,
  VIEW_NAMES,
  type ViewName,
  viewSegNear,
  viewUnits,
} from "../game/viewDrawing";
import { views } from "../game/views";
import { viewsLayout } from "../game/viewsLayout";
import { t } from "../i18n";

/** Three dot grids of the right size; the player drags between dots to draw each view */
const { puzzle, mode, tool } = useGame();
const sheet = useReverse();
const { mine, marks, solved } = sheet;

const v = computed(() => views(puzzle.value));
const at = computed(() => viewsLayout(v.value));
const grids = computed(() =>
  VIEW_NAMES.map((name) => {
    const cols = v.value[name].length;
    const rows = v.value[name][0].length;
    const { ox, oy } = at.value[name];
    let dots = "";
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) dots += `M${ox + i} ${oy + j}h0`;
    return { name, cols, rows, ox, oy, dots };
  }),
);
const grid = (name: ViewName) => grids.value.find((g) => g.name === name)!;
/** grid point (i, j up from the bottom) → sheet position */
const pos = (name: ViewName, i: number, j: number): Pt => {
  const g = grid(name);
  return [g.ox + i, g.oy + g.rows - j];
};

const ends = (key: string) => {
  const { view, seg } = parseViewSeg(key);
  const [x1, y1] = pos(view, seg[0], seg[1]);
  const [x2, y2] = pos(view, seg[2], seg[3]);
  return { key, x1, y1, x2, y2 };
};
const lines = computed(() =>
  [...mine.value].map((k) => ({ ...ends(k), bad: !!marks.value?.extra?.has(k) })),
);
const ghosts = computed(() => (marks.value?.ghost ?? []).map(ends));

const svg = useTemplateRef("svg");
/** how close the pointer must pass to a dot */
const REACH = 0.45;

/** pointer → the grid under it (with half a cell of slack) and the position in that grid's units */
function locate(ev: PointerEvent, only?: ViewName) {
  const [x, y] = svgPoint(svg.value!, ev);
  for (const g of grids.value) {
    const gx = x - g.ox;
    const gy = g.oy + g.rows - y;
    const inside = gx > -0.5 && gx < g.cols + 0.5 && gy > -0.5 && gy < g.rows + 0.5;
    if (only ? g.name !== only : !inside) continue;
    const clamp = (n: number, max: number) => Math.min(max, Math.max(0, Math.round(n)));
    return { view: g.name, gx, gy, dot: [clamp(gx, g.cols), clamp(gy, g.rows)] as Pt };
  }
  return null;
}
/** a dot of one of the three grids */
type Dot = { view: ViewName; dot: Pt };
const stroke = useStroke<Dot>(sheet, {
  start(ev) {
    const a = locate(ev);
    return a && { dot: { view: a.view, dot: a.dot }, at: [a.gx, a.gy] };
  },
  reach(ev, from) {
    const { gx, gy, dot } = locate(ev, from.view)!;
    const near = Math.hypot(dot[0] - gx, dot[1] - gy) <= REACH;
    return { dot: near ? { view: from.view, dot } : null, at: [gx, gy] };
  },
  line: (from, to) => viewUnits(from.view, from.dot, to.dot, mode.value === "slope"),
  piece(ev) {
    const a = locate(ev);
    return a && viewSegNear(mine.value, a.view, a.gx, a.gy);
  },
});
const dragLine = computed(() => {
  const d = stroke.drag.value;
  if (!d) return null;
  const [x1, y1] = pos(d.from.view, ...d.from.dot);
  const [x2, y2] = pos(d.from.view, ...d.at);
  return { x1, y1, x2, y2 };
});
</script>

<template>
  <svg
    ref="svg"
    :viewBox="at.viewBox"
    class="canvas"
    :class="{ erase: tool === 'erase', locked: solved }"
    role="application"
    :aria-label="t('aria.viewsBoard')"
    @pointerdown.prevent="stroke.down"
    @pointermove="stroke.move"
    @pointerup="stroke.up"
    @pointercancel="stroke.cancel"
    @contextmenu.prevent
  >
    <g v-for="g in grids" :key="g.name">
      <rect
        v-if="solved"
        :x="g.ox"
        :y="g.oy"
        :width="g.cols"
        :height="g.rows"
        fill="var(--good)"
        opacity=".12"
      />
      <path :d="g.dots" stroke="var(--dot)" stroke-width=".12" stroke-linecap="round" fill="none" />
      <text :x="g.ox + g.cols / 2" :y="g.oy + g.rows + 0.5" text-anchor="middle">
        {{ t(`view.${g.name}`) }}
      </text>
    </g>
    <line
      v-for="l in ghosts"
      :key="l.key"
      :x1="l.x1"
      :y1="l.y1"
      :x2="l.x2"
      :y2="l.y2"
      stroke="var(--good)"
      stroke-width=".06"
      stroke-linecap="round"
      stroke-dasharray=".1 .12"
    />
    <line
      v-for="l in lines"
      :key="l.key"
      :x1="l.x1"
      :y1="l.y1"
      :x2="l.x2"
      :y2="l.y2"
      :stroke="l.bad ? 'var(--bad)' : 'var(--ink)'"
      stroke-width=".07"
      stroke-linecap="round"
    />
    <template v-if="dragLine">
      <line
        :x1="dragLine.x1"
        :y1="dragLine.y1"
        :x2="dragLine.x2"
        :y2="dragLine.y2"
        stroke="var(--ink)"
        stroke-width=".07"
        stroke-linecap="round"
        opacity=".75"
      />
      <circle :cx="dragLine.x1" :cy="dragLine.y1" r=".12" fill="var(--accent)" />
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
  font-family: var(--font-mono);
  font-size: 0.24px;
  fill: var(--muted);
}
</style>
