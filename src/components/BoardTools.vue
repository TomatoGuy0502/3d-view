<script setup lang="ts">
import { usePuzzle } from "../composables/usePuzzle";

const { tool, message, undo, clear, hint, reveal, check } = usePuzzle();
</script>

<template>
  <div class="tools">
    <button :aria-pressed="tool === 'draw'" @click="tool = 'draw'">畫線</button>
    <button :aria-pressed="tool === 'erase'" @click="tool = 'erase'">橡皮擦</button>
    <button @click="undo">復原</button>
    <button @click="clear">清空</button>
    <span class="spacer"></span>
    <button @click="hint">提示</button>
    <button @click="reveal">看答案</button>
    <button class="primary" @click="check">對答案</button>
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
