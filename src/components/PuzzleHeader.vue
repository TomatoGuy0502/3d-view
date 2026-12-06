<script setup lang="ts">
import { useGame } from "../composables/useGame";

const { play, mode, level, done, setPlay, setMode, prevLevel, nextLevel } = useGame();
const PLAYS = [
  ["draw", "畫立體圖"],
  ["reverse", "畫三視圖"],
  ["build", "堆積木"],
] as const;
</script>

<template>
  <header>
    <h1>三視圖<span>立體畫</span></h1>
    <div class="group" role="group" aria-label="玩法">
      <button
        v-for="[id, label] in PLAYS"
        :key="id"
        :aria-pressed="play === id"
        @click="setPlay(id)"
      >
        {{ label }}
      </button>
    </div>
    <div class="group" role="group" aria-label="難度">
      <button :aria-pressed="mode === 'cube'" @click="setMode('cube')">方塊</button>
      <button
        :aria-pressed="mode === 'slope'"
        :disabled="play === 'build'"
        :title="play === 'build' ? '堆積木只有方塊' : undefined"
        @click="setMode('slope')"
      >
        斜坡
      </button>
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
  gap: 10px 16px;
}
h1 {
  font-size: 20px;
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.02em;
}
h1 span {
  margin-left: 6px;
  padding: 2px 8px;
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent);
}
.group {
  display: flex;
  gap: 6px;
}
.level {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  font-family: var(--font-mono);
}
.level b {
  min-width: 92px;
  text-align: center;
  font-weight: 500;
}
</style>
