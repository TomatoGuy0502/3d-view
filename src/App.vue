<script setup lang="ts">
import BoardTools from "./components/BoardTools.vue";
import BuildBoard from "./components/BuildBoard.vue";
import ConfettiBurst from "./components/ConfettiBurst.vue";
import DrawingBoard from "./components/DrawingBoard.vue";
import PuzzleHeader from "./components/PuzzleHeader.vue";
import SolidPanel from "./components/SolidPanel.vue";
import UpdateToast from "./components/UpdateToast.vue";
import ViewsBoard from "./components/ViewsBoard.vue";
import ViewsPanel from "./components/ViewsPanel.vue";
import { useGame } from "./composables/useGame";
import { t } from "./i18n";

const { play } = useGame();
</script>

<template>
  <!-- layout: 製圖桌。上方一條工具列，左欄是題目，右欄是作答區（依玩法換畫板），下方一排工具 -->
  <div class="page">
    <PuzzleHeader />
    <ConfettiBurst />
    <UpdateToast />
    <div class="main">
      <SolidPanel v-if="play === 'reverse'" />
      <ViewsPanel v-else />
      <section class="sheet">
        <template v-if="play === 'draw'">
          <h2>{{ t("panel.boardDraw") }}</h2>
          <DrawingBoard />
        </template>
        <template v-else-if="play === 'reverse'">
          <h2>{{ t("panel.boardReverse") }}</h2>
          <ViewsBoard />
        </template>
        <template v-else>
          <h2>{{ t("panel.boardBuild") }}</h2>
          <BuildBoard />
        </template>
        <BoardTools />
      </section>
    </div>
  </div>
</template>

<style scoped>
/* The page is exactly one screen tall: the header takes what it needs, the panels share the
   rest, and inside each panel the diagram is the part that shrinks (see .canvas). */
.page {
  height: 100dvh;
  display: flex;
  flex-direction: column;
}
.main {
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
  padding: 14px 16px 16px;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 14px;
}
@media (max-width: 720px) {
  /* stacked: a short strip for the question, the rest for the board fingers work on */
  .main {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 2fr) minmax(0, 5fr);
    gap: 10px;
    padding: 10px;
  }
}
</style>
