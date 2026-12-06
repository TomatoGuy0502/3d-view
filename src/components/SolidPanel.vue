<script setup lang="ts">
import { computed } from "vue";
import { useGame } from "../composables/useGame";
import { roomy } from "../composables/useMedia";
import { toScreen } from "../game/board";
import { segEnds } from "../game/lattice";

/** The puzzle as a shaded isometric picture (the question of reverse play) */
const { sol, mode } = useGame();

const PAD = 0.4;
const faces = computed(() =>
  sol.value.faces.map((f) => ({ type: f.type, pts: f.pts.map((p) => toScreen(...p)) })),
);
const viewBox = computed(() => {
  const xs = faces.value.flatMap((f) => f.pts.map((p) => p[0]));
  const ys = faces.value.flatMap((f) => f.pts.map((p) => p[1]));
  const x0 = Math.min(...xs) - PAD;
  const y0 = Math.min(...ys) - PAD;
  return `${x0} ${y0} ${Math.max(...xs) + PAD - x0} ${Math.max(...ys) + PAD - y0}`;
});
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
    <h2>題目 · 立體圖</h2>
    <svg class="canvas" :viewBox="viewBox" role="img" aria-label="從右前上方看到的立體圖">
      <polygon
        v-for="(f, i) in faces"
        :key="i"
        :points="f.pts.join(' ')"
        :fill="`var(--${f.type})`"
        :stroke="`var(--${f.type})`"
        stroke-width=".02"
      />
      <path :d="lines" fill="none" stroke="var(--ink)" stroke-width=".06" stroke-linecap="round" />
    </svg>
    <details class="rules" :open="roomy">
      <summary>規則</summary>
      <ul>
        <li>左下那面是「前」，右下那面是「右」。</li>
        <li>三個視圖都要畫：外框，加上表面有高低落差的每一條線。</li>
        <li>上視圖的下緣是前面，右緣是右面。</li>
        <li>看不到的地方沒有藏積木：每一疊的頂面都看得到。</li>
        <li v-if="mode === 'slope'">斜坡從正面或側面看是一條 45° 斜線。</li>
      </ul>
    </details>
  </section>
</template>
