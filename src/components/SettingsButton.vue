<script setup lang="ts">
import { Download, Moon, Settings, Share, Sun, Trash2 } from "@lucide/vue";
import { ref, useTemplateRef } from "vue";
import { canBuzz, haptics } from "../composables/useHaptics";
import { dark, toggleTheme } from "../composables/useTheme";
import { updateSave } from "../game/storage";

/** The gear in the top bar and the dialog it opens: what is set once, not per puzzle */
const dialog = useTemplateRef("dialog");

/* Installing to the home screen. Chrome hands over its own prompt to show when asked; Safari on
   an iPhone or iPad has no prompt at all, so there the steps are spelled out instead. */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}
let installPrompt: InstallPrompt | null = null;
const canInstall = ref(false);
addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault(); // no banner of the browser's own: the button here asks
  installPrompt = ev as InstallPrompt;
  canInstall.value = true;
});
addEventListener("appinstalled", () => (canInstall.value = false));
async function install() {
  dialog.value!.close();
  await installPrompt?.prompt();
  canInstall.value = false; // a prompt can be used once
}

function forget() {
  if (!confirm("所有玩法的過關紀錄和畫到一半的題目都會清掉，不能復原。確定要重設嗎？")) return;
  updateSave((s) => {
    delete s.done;
    delete s.draw;
    delete s.build;
    delete s.lv;
  });
  // every board reads its save as it loads
  location.reload();
}
// an iPad says it is a Mac, but a Mac has no touch screen
const iOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
const showSteps = iOS && !matchMedia("(display-mode: standalone)").matches;
</script>

<template>
  <button
    class="gear"
    aria-label="設定"
    title="設定"
    aria-haspopup="dialog"
    @click="dialog!.showModal()"
  >
    <Settings :size="18" />
  </button>
  <!-- a click on the backdrop lands on the dialog itself -->
  <dialog ref="dialog" aria-label="設定" @click.self="dialog!.close()">
    <div class="settings">
      <h2>設定</h2>
      <div class="row">
        <span>主題</span>
        <button @click="toggleTheme">
          <component :is="dark ? Moon : Sun" :size="16" />{{ dark ? "深色" : "淺色" }}
        </button>
      </div>
      <div v-if="canBuzz" class="row">
        <span>畫到點、放積木時震動</span>
        <button :aria-pressed="haptics" @click="haptics = !haptics">
          {{ haptics ? "開" : "關" }}
        </button>
      </div>
      <div v-if="canInstall" class="row">
        <span>放到主畫面，沒網路也能玩</span>
        <button @click="install"><Download :size="16" />安裝</button>
      </div>
      <p v-else-if="showSteps" class="steps">
        想放到主畫面、沒網路也能玩：按瀏覽器的「分享」<Share :size="14" />，再選「加入主畫面」。
      </p>
      <div class="row">
        <span>清掉所有過關紀錄</span>
        <button @click="forget"><Trash2 :size="16" />重設進度</button>
      </div>
      <button class="close" @click="dialog!.close()">完成</button>
    </div>
  </dialog>
</template>

<style scoped>
.gear {
  padding: 7px 10px;
}
.settings {
  padding: 16px;
  width: min(340px, 86vw);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 14px;
}
.steps {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}
.steps svg {
  vertical-align: -2px;
}
.close {
  margin-top: 6px;
}
@media (max-width: 720px) {
  .gear {
    order: 1;
    padding: 5px 8px;
  }
}
</style>
