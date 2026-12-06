<script setup lang="ts">
import BoardTools from "./components/BoardTools.vue";
import DrawingBoard from "./components/DrawingBoard.vue";
import PuzzleHeader from "./components/PuzzleHeader.vue";
import ViewsPanel from "./components/ViewsPanel.vue";
</script>

<template>
  <!-- layout: 製圖桌。左欄是題目三視圖，右欄是等角點陣畫板，下方一排工具 -->
  <div class="wrap">
    <PuzzleHeader />
    <div class="main">
      <ViewsPanel />
      <section class="sheet">
        <h2>畫板 · 畫出斜上方看到的樣子</h2>
        <DrawingBoard />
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
