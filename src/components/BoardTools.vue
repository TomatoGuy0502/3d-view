<script setup lang="ts">
import { computed } from "vue";
import { useBuild } from "../composables/useBuild";
import { useDrawing } from "../composables/useDrawing";
import { useGame } from "../composables/useGame";
import { useReverse } from "../composables/useReverse";

/** One toolbar for whichever play is active: every play offers the same four actions */
const { play, tool, message } = useGame();
const sheets = { draw: useDrawing(), reverse: useReverse(), build: useBuild() };
const sheet = computed(() => sheets[play.value]);
/** a solved board only offers "clear" */
const locked = computed(() => sheet.value.solved.value);
</script>

<template>
  <div class="tools">
    <button :aria-pressed="tool === 'draw'" :disabled="locked" @click="tool = 'draw'">
      {{ play === "build" ? "放積木" : "畫線" }}
    </button>
    <button
      :aria-pressed="tool === 'erase'"
      :disabled="locked"
      title="按滑鼠右鍵也可以擦掉"
      @click="tool = 'erase'"
    >
      {{ play === "build" ? "拿掉" : "橡皮擦" }}
    </button>
    <button :disabled="locked" @click="sheet.undo()">復原</button>
    <button @click="sheet.clear()">清空</button>
    <span class="spacer"></span>
    <button :disabled="locked" @click="sheet.hint()">提示</button>
    <button :disabled="locked" @click="sheet.reveal()">看答案</button>
  </div>
  <div class="msg" :class="message.kind" aria-live="polite">{{ message.text }}</div>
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
  display: grid;
  align-items: center;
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
@media (max-width: 720px) {
  .tools {
    gap: 5px;
    margin-top: 8px;
  }
  .msg {
    margin-top: 8px;
    padding: 6px 10px;
    font-size: 13px;
    /* narrower lines: the longest messages take three */
    min-height: calc(3lh + 14px);
  }
}
</style>
