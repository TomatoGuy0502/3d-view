<script setup lang="ts">
import { computed, watch } from "vue";
import { useGame } from "../composables/useGame";
import { roomy } from "../composables/useMedia";
import { useReverse } from "../composables/useReverse";
import { useSpin } from "../composables/useSpin";
import { toScreen } from "../game/board";
import { segEnds } from "../game/lattice";
import { maxTh } from "../game/model";
import { solidFaces } from "../game/solid";
import { t } from "../i18n";

/** The puzzle as a shaded isometric picture (the question of reverse play) */
const { sol, mode, puzzle } = useGame();
const { solved } = useReverse();

const PAD = 0.4;
const faces = computed(() =>
  sol.value.faces.map((f) => ({ type: f.type, pts: f.pts.map((p) => toScreen(...p)) })),
);

// Once the views are drawn, dragging turns the solid to check them against it
const { spun, slide, reset, grab, drag, release, key, lens } = useSpin();
watch([solved, puzzle], reset);
/** the middle of the solid, and where that is in the picture */
const mid = computed(() => {
  const m = puzzle.value;
  const c = [m.W / 2, m.D / 2, maxTh(m) / 2];
  return { c, at: toScreen(c[0] - c[2], c[1] + c[2]), r: Math.hypot(...c) * Math.sqrt(1.5) + PAD };
});
/** tight around the picture; grows to hold the solid at any angle as it starts to turn */
const viewBox = computed(() => {
  const xs = faces.value.flatMap((f) => f.pts.map((p) => p[0]));
  const ys = faces.value.flatMap((f) => f.pts.map((p) => p[1]));
  const x0 = Math.min(...xs) - PAD;
  const y0 = Math.min(...ys) - PAD;
  const { at, r } = mid.value;
  const tight = [x0, y0, Math.max(...xs) + PAD - x0, Math.max(...ys) + PAD - y0];
  return tight
    .map((v, i) => v + ([at[0] - r, at[1] - r, 2 * r, 2 * r][i] - v) * slide.value)
    .join(" ");
});
const solid = computed(() => solidFaces(puzzle.value));
/** the turned solid, far faces first */
const spunFaces = computed(() => {
  if (!spun.value) return [];
  const { depth, xy } = lens(mid.value.c, mid.value.at, mid.value.at);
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
  if (!solved.value) return;
  (ev.currentTarget as Element).setPointerCapture(ev.pointerId);
  grab(ev);
}
const lines = computed(() =>
  [...sol.value.segs]
    .map((k) => {
      const [p, q] = segEnds(k);
      return `M${toScreen(...p).join(" ")}L${toScreen(...q).join(" ")}`;
    })
    .join(""),
);
</script>

<template>
  <section class="sheet">
    <h2>{{ t("panel.solid") }}</h2>
    <svg
      class="canvas"
      :class="{ turns: solved }"
      :viewBox="viewBox"
      :role="solved ? 'application' : 'img'"
      :aria-label="t(solved ? 'aria.solidSpin' : 'aria.solidSeen')"
      :tabindex="solved ? 0 : -1"
      @keydown="solved && key($event)"
      @pointerdown="down"
      @pointermove="drag"
      @pointerup="release"
      @pointercancel="release"
    >
      <template v-if="spun">
        <template v-for="(f, i) in spunFaces" :key="i">
          <polygon
            :points="f.points"
            :fill="`var(--${f.type})`"
            :stroke="`var(--${f.type})`"
            stroke-width=".02"
          />
          <path :d="f.lines" stroke="var(--ink)" stroke-width=".06" stroke-linecap="round" />
        </template>
      </template>
      <template v-else>
        <polygon
          v-for="(f, i) in faces"
          :key="i"
          :points="f.pts.join(' ')"
          :fill="`var(--${f.type})`"
          :stroke="`var(--${f.type})`"
          stroke-width=".02"
        />
        <path
          :d="lines"
          fill="none"
          stroke="var(--ink)"
          stroke-width=".06"
          stroke-linecap="round"
        />
      </template>
    </svg>
    <details class="rules" :open="roomy">
      <summary>{{ t("panel.rules") }}</summary>
      <ul>
        <li>{{ t("rules.solidFrontRight") }}</li>
        <li>{{ t("rules.drawAll") }}</li>
        <li>{{ t("rules.topEdge") }}</li>
        <li>{{ t("rules.hidden") }}</li>
        <li v-if="mode === 'slope'">{{ t("rules.slopeLine") }}</li>
      </ul>
    </details>
  </section>
</template>

<style scoped>
svg.turns {
  touch-action: none;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
}
svg.turns:active {
  cursor: grabbing;
}
</style>
