<script setup lang="ts">
import { computed } from "vue";
import type { Model } from "../game/types";
import { views } from "../game/views";
import { viewsLayout } from "../game/viewsLayout";
import ViewGrid from "./ViewGrid.vue";

/** Top, front and right view of a (non-empty) model on one sheet */
const props = defineProps<{ model: Model }>();
const v = computed(() => views(props.model));
const at = computed(() => viewsLayout(v.value));
</script>

<template>
  <svg class="canvas" :viewBox="at.viewBox" role="img" aria-label="上視圖、前視圖、右視圖">
    <ViewGrid :grid="v.top" v-bind="at.top" />
    <ViewGrid :grid="v.front" v-bind="at.front" />
    <ViewGrid :grid="v.side" v-bind="at.side" />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 440px;
}
</style>
