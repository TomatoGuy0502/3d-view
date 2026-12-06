<script setup lang="ts">
import { useGame } from "../composables/useGame";
import { dark, toggleTheme } from "../composables/useTheme";

/** The top bar: what to play (play + difficulty), which level, and the theme */
const { play, mode, level, done, setPlay, setMode, prevLevel, nextLevel } = useGame();
const PLAYS = [
  ["draw", "畫立體圖"],
  ["reverse", "畫三視圖"],
  ["build", "堆積木"],
] as const;
</script>

<template>
  <header>
    <div class="bar">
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
        <b :class="{ done }">第 {{ level }} 題{{ done ? " ✓" : "" }}</b>
        <button aria-label="下一題" @click="nextLevel">▶</button>
      </div>
      <button
        class="theme"
        :aria-label="dark ? '切換成淺色主題' : '切換成深色主題'"
        :title="dark ? '淺色主題' : '深色主題'"
        @click="toggleTheme"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <!-- sun in dark mode (what you switch to), moon in light mode -->
          <g v-if="dark" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
          </g>
          <path
            v-else
            d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </header>
</template>

<style scoped>
/* full-width strip; its content lines up with the panels below */
header {
  background: var(--sheet);
  border-bottom: 1px solid var(--rule);
}
.bar {
  max-width: 1040px;
  margin: 0 auto;
  padding: 10px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}
h1 {
  font-size: 20px;
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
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
.level b.done {
  color: var(--good);
}
.theme {
  display: grid;
  place-items: center;
  padding: 7px 10px;
}
/* phone: title, level and theme on the first row, the two button groups on the second */
@media (max-width: 720px) {
  .bar {
    padding: 8px 10px;
    gap: 6px 8px;
  }
  h1 {
    font-size: 16px;
  }
  .level {
    order: 1;
    gap: 4px;
  }
  .level b {
    min-width: 72px;
  }
  .theme {
    order: 1;
    padding: 5px 8px;
  }
  .group {
    order: 2;
    gap: 4px;
  }
}
</style>
