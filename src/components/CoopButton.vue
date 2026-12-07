<script setup lang="ts">
import { Link, LogOut, Users } from "@lucide/vue";
import { computed, useTemplateRef, watch } from "vue";
import { coop, host, invite, leave, partner } from "../composables/useCoop";
import { play, say } from "../composables/useGame";
import { t } from "../i18n";

/**
 * Playing together: the button in the top bar and the dialog it opens. Starting, passing the link
 * on and stopping all happen in the dialog, so a stray tap on the button never ends the game.
 */
const dialog = useTemplateRef("dialog");

/** what the dialog says: nobody in, waiting with a link, connecting, partner away, or playing */
const status = computed(() =>
  coop.value === "on"
    ? "on"
    : coop.value === "off"
      ? "off"
      : invite.value
        ? "waiting"
        : partner.value
          ? "lost"
          : "joining",
);
// the partner is in: nothing left to do here
watch(coop, (v) => v === "on" && dialog.value?.close());

/** passes the link on: the phone's share sheet, else the clipboard; the link stays on show to copy by hand */
async function share(url: string) {
  try {
    if (navigator.share) {
      await navigator.share({ title: t("title"), url });
      return say(() => t("coop.shared"));
    }
  } catch {
    // the share sheet was closed: copy the link instead
  }
  try {
    await navigator.clipboard.writeText(url);
    say(() => t("coop.copied"));
  } catch {
    say(() => t("header.copyFailed"), "bad");
  }
}
function stop() {
  dialog.value!.close();
  leave();
}
</script>

<template>
  <!-- playing together is draw play only -->
  <button
    v-if="play === 'draw' || coop !== 'off'"
    class="together"
    :aria-label="t('coop.invite')"
    :title="t('coop.invite')"
    aria-haspopup="dialog"
    @click="dialog!.showModal()"
  >
    <Users :size="18" />
    <span v-if="coop !== 'off'" class="dot" :class="{ on: coop === 'on' }"></span>
  </button>
  <!-- a click on the backdrop lands on the dialog itself -->
  <dialog ref="dialog" :aria-label="t('coop.invite')" @click.self="dialog!.close()">
    <div class="box">
      <h2>{{ t("coop.invite") }}</h2>
      <p v-if="status === 'off'">{{ t("coop.about") }}</p>
      <p v-else role="status" :class="{ good: status === 'on' }">
        {{ t(`coop.status.${status}`) }}
      </p>
      <template v-if="status === 'off'">
        <button class="main" @click="share(host())">
          <Link :size="16" />{{ t("coop.start") }}
        </button>
      </template>
      <template v-else>
        <template v-if="invite">
          <input
            :value="invite"
            readonly
            :aria-label="t('coop.linkLabel')"
            @focus="($event.target as HTMLInputElement).select()"
          />
          <button @click="share(invite)"><Link :size="16" />{{ t("coop.reshare") }}</button>
        </template>
        <button @click="stop"><LogOut :size="16" />{{ t("coop.leave") }}</button>
      </template>
      <button class="close" @click="dialog!.close()">{{ t("settings.done") }}</button>
    </div>
  </dialog>
</template>

<style scoped>
.together {
  position: relative;
  padding: 7px 10px;
}
/* grey while waiting or the partner is away, green while two are playing */
.dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted);
}
.dot.on {
  background: var(--good);
}
.box {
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
p {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
}
.good {
  color: var(--good);
}
input {
  font: inherit;
  font-size: 13px;
  font-family: var(--font-mono);
  padding: 8px;
  border: 1px solid var(--rule);
  border-radius: 8px;
  background: var(--paper);
  color: var(--ink);
  min-width: 0;
}
.main {
  border-color: var(--accent);
  color: var(--accent);
}
.close {
  margin-top: 6px;
}
@media (max-width: 720px) {
  .together {
    padding: 5px 8px;
  }
}
</style>
