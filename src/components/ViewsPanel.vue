<script setup lang="ts">
import { computed } from "vue";
import { usePuzzle } from "../composables/usePuzzle";
import { views } from "../game/views";
import ViewGrid from "./ViewGrid.vue";

const { puzzle, mode } = usePuzzle();

const GAP = 1.3;
const PAD = 0.4;
const v = computed(() => views(puzzle.value));
const viewBox = computed(
  () =>
    `0 0 ${v.value.W + GAP + v.value.D + PAD * 2} ${v.value.D + GAP + v.value.H + PAD * 2 + 0.5}`,
);
</script>

<template>
  <section class="sheet">
    <h2>題目 · 三視圖</h2>
    <svg :viewBox="viewBox" role="img" aria-label="上視圖、前視圖、右視圖">
      <ViewGrid :grid="v.top" :ox="PAD" :oy="PAD" label="上視圖" />
      <ViewGrid :grid="v.front" :ox="PAD" :oy="PAD + v.D + GAP" label="前視圖" />
      <ViewGrid :grid="v.side" :ox="PAD + v.W + GAP" :oy="PAD + v.D + GAP" label="右視圖" />
    </svg>
    <ul>
      <li>線條代表表面有高低落差的地方。</li>
      <li>積木都從地面往上疊，沒有懸空的部分。</li>
      <li v-if="mode === 'slope'">斜坡只會出現在每一疊的最上面，往右或往前下降，每格降一層。</li>
      <li v-else>這個難度只有方塊，沒有斜坡。</li>
      <li>上視圖的下緣是前面，右緣是右面。</li>
      <li>畫板上，左下那面是「前」，右下那面是「右」。</li>
    </ul>
  </section>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 440px;
}
ul {
  margin: 10px 0 0;
  padding: 0 0 0 18px;
  color: var(--muted);
  font-size: 13px;
}
</style>
