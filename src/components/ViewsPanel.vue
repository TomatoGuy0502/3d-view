<script setup lang="ts">
import { useGame } from "../composables/useGame";
import { narrow, roomy } from "../composables/useMedia";
import { t } from "../i18n";
import ThreeViews from "./ThreeViews.vue";

const { puzzle, mode, play } = useGame();
</script>

<template>
  <section class="sheet">
    <h2>{{ t("panel.views") }}</h2>
    <ThreeViews :model="puzzle" :row="narrow" />
    <details class="rules" :open="roomy">
      <summary>{{ t("panel.rules") }}</summary>
      <ul>
        <li>{{ t("rules.lines") }}</li>
        <li>{{ t("rules.grounded") }}</li>
        <li v-if="mode === 'slope'">{{ t("rules.slope") }}</li>
        <li v-else>{{ t("rules.cubesOnly") }}</li>
        <li>{{ t("rules.topEdge") }}</li>
        <li v-if="play === 'draw'">{{ t("rules.boardFrontRight") }}</li>
        <li v-else>{{ t("rules.anywhere") }}</li>
      </ul>
    </details>
  </section>
</template>
