<script setup lang="ts">
import { usePuzzle } from "../composables/usePuzzle";

const { mode, level, done, setMode, prevLevel, nextLevel } = usePuzzle();
</script>

<template>
  <header>
    <h1>三視圖立體畫</h1>
    <div class="modes" role="group" aria-label="難度">
      <button :aria-pressed="mode === 'cube'" @click="setMode('cube')">方塊</button>
      <button :aria-pressed="mode === 'slope'" @click="setMode('slope')">斜坡</button>
    </div>
    <div class="level">
      <button aria-label="上一題" :disabled="level <= 1" @click="prevLevel">◀</button>
      <b>第 {{ level }} 題{{ done ? " ✓" : "" }}</b>
      <button aria-label="下一題" @click="nextLevel">▶</button>
    </div>
  </header>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
h1 {
  font-size: 20px;
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.modes {
  display: flex;
  gap: 6px;
  margin-right: auto;
  margin-left: 8px;
}
.level {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
}
.level b {
  min-width: 92px;
  text-align: center;
  font-weight: 500;
}
</style>
