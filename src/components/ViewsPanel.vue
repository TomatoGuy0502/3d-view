<script setup lang="ts">
import { useGame } from "../composables/useGame";
import { narrow, roomy } from "../composables/useMedia";
import ThreeViews from "./ThreeViews.vue";

const { puzzle, mode, play } = useGame();
</script>

<template>
  <section class="sheet">
    <h2>題目 · 三視圖</h2>
    <ThreeViews :model="puzzle" :row="narrow" />
    <details class="rules" :open="roomy">
      <summary>規則</summary>
      <ul>
        <li>線條代表表面有高低落差的地方。</li>
        <li>積木都從地面往上疊，沒有懸空的部分。</li>
        <li v-if="mode === 'slope'">斜坡只會出現在每一疊的最上面，往右或往前下降，每格降一層。</li>
        <li v-else>這個難度只有方塊，沒有斜坡。</li>
        <li>上視圖的下緣是前面，右緣是右面。</li>
        <li v-if="play === 'draw'">畫板上，左下那面是「前」，右下那面是「右」。</li>
        <li v-else>放在地板的哪個位置都可以，只要三個視圖一樣就算對。</li>
      </ul>
    </details>
  </section>
</template>
