<script setup lang="ts">
import { useGame } from "../composables/useGame";
import { compact, narrow, roomy } from "../composables/useMedia";
import { t } from "../i18n";
import RulesList from "./RulesList.vue";
import ThreeViews from "./ThreeViews.vue";

const { puzzle } = useGame();
</script>

<template>
  <section class="sheet">
    <h2>{{ t("panel.views") }}</h2>
    <ThreeViews :model="puzzle" :row="narrow" />
    <details v-if="!compact" class="rules" :open="roomy">
      <summary>{{ t("panel.rules") }}</summary>
      <RulesList />
    </details>
  </section>
</template>
