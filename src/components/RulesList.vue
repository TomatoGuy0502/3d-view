<script setup lang="ts">
import { useGame } from "../composables/useGame";
import { t } from "../i18n";

/** The rules of the play on screen: under the question panel, or in the help dialog when space is short */
const { play, mode } = useGame();
</script>

<template>
  <!-- reverse play shows the solid as the question; the others show the three views -->
  <ul v-if="play === 'reverse'">
    <li>{{ t("rules.solidFrontRight") }}</li>
    <li>{{ t("rules.drawAll") }}</li>
    <li>{{ t("rules.topEdge") }}</li>
    <li>{{ t("rules.hidden") }}</li>
    <li v-if="mode === 'slope'">{{ t("rules.slopeLine") }}</li>
  </ul>
  <ul v-else>
    <li>{{ t("rules.lines") }}</li>
    <li>{{ t("rules.grounded") }}</li>
    <li v-if="mode === 'slope'">{{ t("rules.slope") }}</li>
    <li v-else>{{ t("rules.cubesOnly") }}</li>
    <li>{{ t("rules.topEdge") }}</li>
    <li v-if="play === 'draw'">{{ t("rules.boardFrontRight") }}</li>
    <li v-else>{{ t("rules.anywhere") }}</li>
  </ul>
</template>
