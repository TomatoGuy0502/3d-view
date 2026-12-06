<script setup lang="ts">
import BoardTools from "./components/BoardTools.vue";
import BuildBoard from "./components/BuildBoard.vue";
import DrawingBoard from "./components/DrawingBoard.vue";
import PuzzleHeader from "./components/PuzzleHeader.vue";
import SolidPanel from "./components/SolidPanel.vue";
import ViewsBoard from "./components/ViewsBoard.vue";
import ViewsPanel from "./components/ViewsPanel.vue";
import { useGame } from "./composables/useGame";

const { play } = useGame();
</script>

<template>
  <!-- layout: 製圖桌。左欄是題目，右欄是作答區（依玩法換畫板），下方一排工具 -->
  <div class="wrap">
    <PuzzleHeader />
    <div class="main">
      <SolidPanel v-if="play === 'reverse'" />
      <ViewsPanel v-else />
      <section class="sheet">
        <template v-if="play === 'draw'">
          <h2>畫板 · 畫出斜上方看到的樣子</h2>
          <DrawingBoard />
        </template>
        <template v-else-if="play === 'reverse'">
          <h2>畫板 · 畫出三個方向看到的樣子</h2>
          <ViewsBoard />
        </template>
        <template v-else>
          <h2>地板 · 點一下放一塊積木</h2>
          <BuildBoard />
        </template>
        <BoardTools />
      </section>
    </div>
  </div>
</template>

<style scoped>
.wrap {
  max-width: 1040px;
  margin: 0 auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.main {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 14px;
  align-items: start;
}
@media (max-width: 720px) {
  .main {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
