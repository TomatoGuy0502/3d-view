<script setup lang="ts">
import { computed } from "vue";
import { useBuild } from "../composables/useBuild";
import { useDrawing } from "../composables/useDrawing";
import { useGame } from "../composables/useGame";
import { useReverse } from "../composables/useReverse";

/** One toolbar for whichever play is active: every play offers the same five actions */
const { play, tool, message } = useGame();
const sheets = { draw: useDrawing(), reverse: useReverse(), build: useBuild() };
const sheet = computed(() => sheets[play.value]);
</script>

<template>
  <div class="tools">
    <button :aria-pressed="tool === 'draw'" @click="tool = 'draw'">
      {{ play === "build" ? "放積木" : "畫線" }}
    </button>
    <button :aria-pressed="tool === 'erase'" @click="tool = 'erase'">
      {{ play === "build" ? "拿掉" : "橡皮擦" }}
    </button>
    <button @click="sheet.undo()">復原</button>
    <button @click="sheet.clear()">清空</button>
    <span class="spacer"></span>
    <button @click="sheet.hint()">提示</button>
    <button @click="sheet.reveal()">看答案</button>
    <button class="primary" @click="sheet.check()">對答案</button>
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
.msg {
  min-height: 24px;
  margin-top: 8px;
  font-size: 14px;
}
.msg.good {
  color: var(--good);
  font-weight: 500;
}
.msg.bad {
  color: var(--bad);
}
</style>
