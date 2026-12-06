<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { say, slot, useGame } from "../composables/useGame";
import { loadSave, type Solved } from "../game/storage";
import { dark, toggleTheme } from "../composables/useTheme";

/** The top bar: what to play (play + difficulty), which level, and the theme */
const { play, mode, level, done, setPlay, setMode, setLevel, prevLevel, nextLevel } = useGame();
const PLAYS = [
  ["draw", "畫立體圖"],
  ["reverse", "畫三視圖"],
  ["build", "堆積木"],
] as const;
/** how a solved puzzle is marked: alone, or with the answer shown */
const MARK = { 1: "✓", 2: "◐" } as const;
const MARK_NAME = { 1: "已過關", 2: "看答案後完成" } as const;

/* Level overview: the levels of this play and difficulty, solved ones ticked. Levels never
   run out, so it shows whole rows up to a little past the furthest one reached, and a button
   under them brings more. */
const PER_ROW = 6;
const dialog = useTemplateRef("dialog");
const levels = ref<{ n: number; done: 0 | Solved }[]>([]);
let solved: Record<string, Solved> = {};
/** how many puzzles of this play and difficulty are solved, by mark */
const tally = ref({ 1: 0, 2: 0 });
/** show `rows` more rows of levels */
function more(rows: number) {
  for (let n = levels.value.length + 1, end = n + rows * PER_ROW; n < end; n++)
    levels.value.push({ n, done: solved[slot(n)] ?? 0 });
}
function openLevels() {
  solved = loadSave().done ?? {};
  const prefix = slot(0).slice(0, -1);
  let top = level.value;
  tally.value = { 1: 0, 2: 0 };
  for (const k in solved)
    if (k.startsWith(prefix)) {
      top = Math.max(top, Number(k.slice(prefix.length)));
      tally.value[solved[k]]++;
    }
  levels.value = [];
  more(Math.max(4, Math.ceil((top + 1) / PER_ROW) + 1));
  dialog.value!.showModal();
}
async function copyLink() {
  dialog.value!.close();
  try {
    await navigator.clipboard.writeText(location.href);
    say("已複製這一題的連結，貼給別人就能打開同一題。", "good");
  } catch {
    say("複製不了，請直接複製網址列的網址。", "bad");
  }
}
function pick(n: number) {
  dialog.value!.close();
  setLevel(n);
}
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
        <button
          class="pick"
          :class="{ done: done === 1, helped: done === 2 }"
          title="選關"
          aria-haspopup="dialog"
          @click="openLevels"
        >
          第 {{ level }} 題{{ done ? " " + MARK[done] : "" }}
        </button>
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
    <!-- a click on the backdrop lands on the dialog itself -->
    <dialog ref="dialog" aria-label="選關" @click.self="dialog!.close()">
      <div class="levels">
        <h2>
          {{ PLAYS.find((p) => p[0] === play)![1] }} · {{ mode === "cube" ? "方塊" : "斜坡" }}
        </h2>
        <!-- progress, and the key to the two marks -->
        <p class="tally">
          <span class="done">{{ MARK[1] }} 自己解出 {{ tally[1] }} 題</span>
          <span class="helped">{{ MARK[2] }} 看答案後完成 {{ tally[2] }} 題</span>
        </p>
        <ol>
          <li v-for="l in levels" :key="l.n">
            <button
              :class="{ done: l.done === 1, helped: l.done === 2 }"
              :aria-current="l.n === level || undefined"
              :aria-label="`第 ${l.n} 題${l.done ? '，' + MARK_NAME[l.done] : ''}`"
              @click="pick(l.n)"
            >
              {{ l.n }}<span v-if="l.done" aria-hidden="true">{{ MARK[l.done] }}</span>
            </button>
          </li>
        </ol>
        <button class="more" @click="more(4)">更多題目 ▾</button>
        <button class="more" @click="copyLink">複製第 {{ level }} 題的連結</button>
      </div>
    </dialog>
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
.pick {
  min-width: 92px;
  font-family: inherit;
}
.done {
  color: var(--good);
}
.helped {
  color: var(--muted);
}
dialog {
  padding: 0;
  border: 1px solid var(--rule);
  border-radius: var(--radius);
  background: var(--sheet);
  color: var(--ink);
}
dialog::backdrop {
  background: rgb(0 0 0 / 0.45);
}
.levels {
  padding: 16px;
  max-height: 80dvh;
  display: flex;
  flex-direction: column;
}
.more {
  margin-top: 10px;
  color: var(--muted);
}
.tally {
  margin: 0 0 12px;
  display: flex;
  gap: 16px;
  font-size: 13px;
}
.levels h2 {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
}
ol {
  list-style: none;
  margin: 0;
  /* the grid scrolls once there are many rows; the padding keeps the current level's ring unclipped */
  padding: 3px;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(6, 48px);
  gap: 6px;
  font-family: var(--font-mono);
}
ol button {
  position: relative;
  width: 100%;
  height: 48px;
  padding: 0;
  font-family: inherit;
}
ol button[aria-current] {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
ol span {
  position: absolute;
  top: 2px;
  right: 5px;
  font-size: 10px;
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
  .pick {
    min-width: 72px;
  }
  ol {
    grid-template-columns: repeat(6, 42px);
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
