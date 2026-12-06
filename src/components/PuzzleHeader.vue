<script setup lang="ts">
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Contrast,
  Download,
  Link,
  Moon,
  Share,
  Sun,
} from "@lucide/vue";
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
const MARK = { 1: Check, 2: Contrast } as const;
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
/* Installing to the home screen. Chrome hands over its own prompt to show when asked; Safari on
   an iPhone or iPad has no prompt at all, so there the steps are spelled out instead. */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}
let installPrompt: InstallPrompt | null = null;
const canInstall = ref(false);
addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault(); // no banner of the browser's own: the button in the overview asks
  installPrompt = ev as InstallPrompt;
  canInstall.value = true;
});
addEventListener("appinstalled", () => (canInstall.value = false));
async function install() {
  dialog.value!.close();
  await installPrompt?.prompt();
  canInstall.value = false; // a prompt can be used once
}
// an iPad says it is a Mac, but a Mac has no touch screen
const iOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
const showSteps = iOS && !matchMedia("(display-mode: standalone)").matches;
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
        <button aria-label="上一題" :disabled="level <= 1" @click="prevLevel">
          <ChevronLeft :size="18" />
        </button>
        <button
          class="pick"
          :class="{ done: done === 1, helped: done === 2 }"
          title="選關"
          aria-haspopup="dialog"
          @click="openLevels"
        >
          第 {{ level }} 題<component :is="MARK[done]" v-if="done" :size="15" />
        </button>
        <button aria-label="下一題" @click="nextLevel"><ChevronRight :size="18" /></button>
      </div>
      <button
        class="theme"
        :aria-label="dark ? '切換成淺色主題' : '切換成深色主題'"
        :title="dark ? '淺色主題' : '深色主題'"
        @click="toggleTheme"
      >
        <!-- what you switch to: sun in dark mode, moon in light mode -->
        <component :is="dark ? Sun : Moon" :size="18" />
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
          <span class="done"><Check :size="14" />自己解出 {{ tally[1] }} 題</span>
          <span class="helped"><Contrast :size="14" />看答案後完成 {{ tally[2] }} 題</span>
        </p>
        <ol>
          <li v-for="l in levels" :key="l.n">
            <button
              :class="{ done: l.done === 1, helped: l.done === 2 }"
              :aria-current="l.n === level || undefined"
              :aria-label="`第 ${l.n} 題${l.done ? '，' + MARK_NAME[l.done] : ''}`"
              @click="pick(l.n)"
            >
              {{ l.n }}<component :is="MARK[l.done]" v-if="l.done" class="mark" :size="11" />
            </button>
          </li>
        </ol>
        <button class="more" @click="more(4)">更多題目<ChevronDown :size="16" /></button>
        <button class="more" @click="copyLink">
          <Link :size="16" />複製第 {{ level }} 題的連結
        </button>
        <button v-if="canInstall" class="more" @click="install">
          <Download :size="16" />安裝到這台裝置
        </button>
        <p v-else-if="showSteps" class="steps">
          想放到主畫面、沒網路也能玩：按瀏覽器的「分享」<Share :size="14" />，再選「加入主畫面」。
        </p>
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
.steps {
  margin: 12px 0 0;
  max-width: 318px;
  font-size: 13px;
  color: var(--muted);
}
.steps svg {
  vertical-align: -2px;
}
.tally {
  margin: 0 0 12px;
  display: flex;
  gap: 16px;
  font-size: 13px;
}
.tally span {
  display: flex;
  align-items: center;
  gap: 4px;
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
.mark {
  position: absolute;
  top: 4px;
  right: 4px;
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
