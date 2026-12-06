<script setup lang="ts">
import { computed } from "vue";
import type { Grid } from "../game/types";
import { gridEdges } from "../game/views";
import { t } from "../i18n";

/** One orthographic view, drawn in grid units with its bottom-left cell at (ox, oy + rows) */
const props = defineProps<{ grid: Grid; ox: number; oy: number; view: string }>();

const rows = computed(() => props.grid[0].length);
const Y = (j: number) => props.oy + rows.value - j;

const fills = computed(() => {
  const out: string[] = [];
  props.grid.forEach((col, i) =>
    col.forEach((c, j) => {
      const x = props.ox + i;
      const corners = [
        [x, Y(j)],
        [x + 1, Y(j)],
        [x + 1, Y(j + 1)],
        [x, Y(j + 1)],
      ];
      c.forEach((v, k) => {
        if (v !== null) out.push(`${x + 0.5},${Y(j + 0.5)} ${corners[k]} ${corners[(k + 1) % 4]}`);
      });
    }),
  );
  return out;
});

const edges = computed(() =>
  gridEdges(props.grid)
    .segs.map(([x1, y1, x2, y2]) => `M${props.ox + x1} ${Y(y1)}L${props.ox + x2} ${Y(y2)}`)
    .join(""),
);
</script>

<template>
  <g>
    <polygon
      v-for="(pts, i) in fills"
      :key="i"
      :points="pts"
      fill="var(--fill)"
      stroke="var(--fill)"
      stroke-width=".03"
    />
    <path :d="edges" fill="none" stroke="var(--ink)" stroke-width=".07" stroke-linecap="round" />
    <text :x="ox + grid.length / 2" :y="oy + rows + 0.5" text-anchor="middle">{{
      t(`view.${view}`)
    }}</text>
  </g>
</template>

<style scoped>
text {
  font-family: var(--font-mono);
  font-size: 0.26px;
  fill: var(--muted);
}
</style>
