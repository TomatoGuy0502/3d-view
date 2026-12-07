<script setup lang="ts">
import { Box, ChevronRight, Eraser, Eye, Lightbulb, Pencil, RotateCcw, Undo2 } from "@lucide/vue";
import { computed, ref, watch } from "vue";
import { useBuild } from "../composables/useBuild";
import { useDrawing } from "../composables/useDrawing";
import { useGame } from "../composables/useGame";
import { compact } from "../composables/useMedia";
import { useReverse } from "../composables/useReverse";
import { t } from "../i18n";

/** One toolbar for whichever play is active: every play offers the same four actions */
const { play, tool, message, day, daily, next } = useGame();
const sheets = { draw: useDrawing(), reverse: useReverse(), build: useBuild() };
const sheet = computed(() => sheets[play.value]);
/** a solved board only offers "clear" */
const locked = computed(() => sheet.value.solved.value);
/** a message cut short to save room is read in full by tapping it; the next message starts short */
const open = ref(false);
watch(message, () => (open.value = false));
</script>

<template>
  <div class="tools">
    <!-- the four on the left are icons alone: the name is the tooltip and what screen readers read -->
    <button
      class="icon"
      :aria-pressed="tool === 'draw'"
      :disabled="locked"
      :aria-label="t(play === 'build' ? 'tools.place' : 'tools.line')"
      :title="t(play === 'build' ? 'tools.place' : 'tools.line')"
      @click="tool = 'draw'"
    >
      <component :is="play === 'build' ? Box : Pencil" :size="18" />
    </button>
    <button
      class="icon"
      :aria-pressed="tool === 'erase'"
      :disabled="locked"
      :aria-label="t(play === 'build' ? 'tools.take' : 'tools.eraser')"
      :title="`${t(play === 'build' ? 'tools.take' : 'tools.eraser')} · ${t('tools.eraseHint')}`"
      @click="tool = 'erase'"
    >
      <Eraser :size="18" />
    </button>
    <button
      class="icon"
      :disabled="locked"
      :aria-label="t('tools.undo')"
      :title="t('tools.undo')"
      @click="sheet.undo()"
    >
      <Undo2 :size="18" />
    </button>
    <button
      class="icon"
      :aria-label="t('tools.clear')"
      :title="t('tools.clear')"
      @click="sheet.clear()"
    >
      <RotateCcw :size="18" />
    </button>
    <span class="spacer"></span>
    <!-- short of room, the two helps are icons too -->
    <button
      :class="{ icon: compact }"
      :disabled="locked"
      :aria-label="compact ? t('tools.hint') : undefined"
      :title="compact ? t('tools.hint') : undefined"
      @click="sheet.hint()"
    >
      <Lightbulb :size="compact ? 18 : 16" /><template v-if="!compact">{{
        t("tools.hint")
      }}</template>
    </button>
    <button
      :class="{ icon: compact }"
      :disabled="locked"
      :aria-label="compact ? t('tools.reveal') : undefined"
      :title="compact ? t('tools.reveal') : undefined"
      @click="sheet.reveal()"
    >
      <Eye :size="compact ? 18 : 16" /><template v-if="!compact">{{ t("tools.reveal") }}</template>
    </button>
  </div>
  <div class="msg" :class="message.kind">
    <span aria-live="polite" class="text" :class="{ open }" @click="open = !open">{{
      message.text()
    }}</span>
    <!-- right under the thumb once a puzzle is solved, rather than up in the top bar -->
    <button v-if="locked" class="next" @click="next">
      {{ t(day && daily.solved.length === 3 ? "tools.backToLevels" : "tools.next")
      }}<ChevronRight :size="16" />
    </button>
  </div>
</template>

<style scoped>
.tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  align-items: center;
}
.spacer {
  flex: 1;
}
/* a note card under the tools, tinted by what it says */
.msg {
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid var(--rule);
  border-radius: 10px;
  background: var(--canvas);
  font-size: 14px;
  /* always room for two lines (padding and border included), so the board above does not
     resize when a short message replaces a long one */
  min-height: calc(2lh + 22px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.next {
  flex: none;
  padding-right: 8px;
  font-weight: 500;
}
.msg.good {
  border-color: var(--good);
  background: var(--good-soft);
  font-weight: 500;
}
.msg.bad {
  border-color: var(--accent);
  background: var(--accent-soft);
}
/* six buttons fit the panel's one row only with a little less padding */
@media (min-width: 721px) {
  .tools button {
    padding-inline: 10px;
  }
}
/* icon-only tools: a square target on every screen */
.icon {
  min-width: 40px;
}
/* short of room: the message is cut to two lines (one when the phone lies on its side) */
@media (max-width: 720px), (max-height: 500px) {
  .tools {
    gap: 5px;
    margin-top: 8px;
  }
  .msg {
    --lines: 2;
    margin-top: 8px;
    padding: 6px 10px;
    font-size: 13px;
    min-height: calc(var(--lines) * 1lh + 14px);
  }
  .text:not(.open) {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--lines);
    line-clamp: var(--lines);
    overflow: hidden;
  }
}
@media (max-height: 500px) {
  .msg {
    --lines: 1;
  }
}
</style>
