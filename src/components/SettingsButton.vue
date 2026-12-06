<script setup lang="ts">
import { Download, Moon, Settings, Share, Sun, Trash2 } from "@lucide/vue";
import { ref, useTemplateRef } from "vue";
import { I18nT } from "vue-i18n";
import { canBuzz, haptics } from "../composables/useHaptics";
import { dark, toggleTheme } from "../composables/useTheme";
import { updateSave } from "../game/storage";
import { LANGUAGES, type Locale, locale, setLocale, t } from "../i18n";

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
  if (!confirm(t("settings.confirmReset"))) return;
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
    :aria-label="t('settings.title')"
    :title="t('settings.title')"
    aria-haspopup="dialog"
    @click="dialog!.showModal()"
  >
    <Settings :size="18" />
  </button>
  <!-- a click on the backdrop lands on the dialog itself -->
  <dialog ref="dialog" :aria-label="t('settings.title')" @click.self="dialog!.close()">
    <div class="settings">
      <h2>{{ t("settings.title") }}</h2>
      <!-- the dialog focuses its first control: a select there would pop its menu open on a phone -->
      <div class="row">
        <span>{{ t("settings.theme") }}</span>
        <button @click="toggleTheme">
          <component :is="dark ? Moon : Sun" :size="16" />{{
            t(dark ? "settings.dark" : "settings.light")
          }}
        </button>
      </div>
      <div class="row">
        <span>{{ t("settings.language") }}</span>
        <select
          :value="locale"
          :aria-label="t('settings.language')"
          @change="setLocale(($event.target as HTMLSelectElement).value as Locale)"
        >
          <option v-for="(name, id) in LANGUAGES" :key="id" :value="id">{{ name }}</option>
        </select>
      </div>
      <div v-if="canBuzz" class="row">
        <span>{{ t("settings.haptics") }}</span>
        <button :aria-pressed="haptics" @click="haptics = !haptics">
          {{ t(haptics ? "settings.on" : "settings.off") }}
        </button>
      </div>
      <div v-if="canInstall" class="row">
        <span>{{ t("settings.installLabel") }}</span>
        <button @click="install"><Download :size="16" />{{ t("settings.install") }}</button>
      </div>
      <I18nT v-else-if="showSteps" keypath="settings.steps" tag="p" class="steps">
        <template #share><Share :size="14" /></template>
      </I18nT>
      <div class="row">
        <span>{{ t("settings.resetLabel") }}</span>
        <button @click="forget"><Trash2 :size="16" />{{ t("settings.reset") }}</button>
      </div>
      <button class="close" @click="dialog!.close()">{{ t("settings.done") }}</button>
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
select {
  font: inherit;
  color: var(--ink);
  background: var(--sheet);
  border: 1px solid var(--rule);
  border-radius: 10px;
  padding: 7px 10px;
  min-height: 38px;
  cursor: pointer;
}
select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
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
    padding: 5px 8px;
  }
}
</style>
