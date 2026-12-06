<script setup lang="ts">
import { computed } from "vue";
import type { Model } from "../game/types";
import { views } from "../game/views";
import { viewsLayout } from "../game/viewsLayout";
import { t } from "../i18n";
import ViewGrid from "./ViewGrid.vue";

/** Top, front and right view of a (non-empty) model on one sheet */
const props = defineProps<{ model: Model; row?: boolean }>();
const v = computed(() => views(props.model));
const at = computed(() => viewsLayout(v.value, props.row));
</script>

<template>
  <svg class="canvas" :viewBox="at.viewBox" role="img" :aria-label="t('view.all')">
    <ViewGrid :grid="v.top" v-bind="at.top" />
    <ViewGrid :grid="v.front" v-bind="at.front" />
    <ViewGrid :grid="v.side" v-bind="at.side" />
  </svg>
</template>
