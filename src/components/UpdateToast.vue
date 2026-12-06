<script setup lang="ts">
import { RefreshCw, X } from "@lucide/vue";
import { ref } from "vue";
import { t } from "../i18n";

/** A note at the bottom of the screen when a newer build is out than the one that is running */
const stale = ref(false);
// each build names its script after its contents: a page that no longer mentions ours is newer
const mine = document
  .querySelector<HTMLScriptElement>("script[type=module][src]")
  ?.src.split("/")
  .pop();
async function look() {
  if (document.hidden || stale.value || !mine) return;
  try {
    const page = await (await fetch("./", { cache: "no-store" })).text();
    stale.value = !page.includes(mine);
  } catch {
    // offline: nothing newer within reach
  }
}
// an installed game stays open for days; coming back to it is the moment to look
if (import.meta.env.PROD) document.addEventListener("visibilitychange", look);
const reload = () => location.reload();
</script>

<template>
  <div v-if="stale" class="toast" role="status">
    <span>{{ t("toast.newer") }}</span>
    <button @click="reload"><RefreshCw :size="16" />{{ t("toast.reload") }}</button>
    <button :aria-label="t('toast.close')" :title="t('toast.close')" @click="stale = false">
      <X :size="16" />
    </button>
  </div>
</template>

<style scoped>
.toast {
  position: fixed;
  z-index: 10;
  left: 50%;
  bottom: max(16px, env(safe-area-inset-bottom));
  translate: -50%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 8px 8px 14px;
  border: 1px solid var(--rule);
  border-radius: 10px;
  background: var(--sheet);
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.25);
  font-size: 14px;
  white-space: nowrap;
}
</style>
