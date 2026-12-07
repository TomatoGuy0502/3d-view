<script setup lang="ts">
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleQuestionMark,
  Contrast,
  Link,
  Users,
} from "@lucide/vue";
import { ref, useTemplateRef, watch } from "vue";
import { progress, say, useGame } from "../composables/useGame";
import { PLAYS } from "../game/generate";
import { compact } from "../composables/useMedia";
import { coop, host, leave } from "../composables/useCoop";
import type { Solved } from "../game/progress";
import { t } from "../i18n";
import RulesList from "./RulesList.vue";
import SettingsButton from "./SettingsButton.vue";

/**
 * The top bar: what to play (play + difficulty), which level, and the settings. When space is
 * short (`compact`: a phone, either way up) play, difficulty and level share one button.
 */
const {
  play,
  mode,
  level,
  done,
  day,
  daily,
  setPlay,
  setMode,
  setLevel,
  prevLevel,
  nextLevel,
  toggleDaily,
} = useGame();
/** how a solved puzzle is marked: alone, or with the answer shown */
const MARK = { 1: Check, 2: Contrast } as const;
const markName = (m: Solved) => t(m === 1 ? "header.solved" : "header.helped");

/* Level overview: the levels of this play and difficulty, solved ones ticked. Levels never
   run out, so it shows whole rows up to a little past the furthest one reached, and a button
   under them brings more. */
const PER_ROW = 6;
const menu = useTemplateRef("menu");
const rules = useTemplateRef("rules");
/** what the dialog shows: play and difficulty, the levels, or both under the one compact button */
const section = ref<"mode" | "levels" | "both">("both");
const levels = ref<{ n: number; done: 0 | Solved }[]>([]);
let solved = new Map<number, Solved>();
/** how many puzzles of this play and difficulty are solved, by mark */
const tally = ref({ 1: 0, 2: 0 });
/** show `rows` more rows of levels */
function more(rows: number) {
  for (let n = levels.value.length + 1, end = n + rows * PER_ROW; n < end; n++)
    levels.value.push({ n, done: solved.get(n) ?? 0 });
}
function fillLevels() {
  solved = progress.marks(play.value, mode.value);
  let top = level.value;
  tally.value = { 1: 0, 2: 0 };
  for (const [n, m] of solved) {
    top = Math.max(top, n);
    tally.value[m]++;
  }
  levels.value = [];
  more(Math.max(4, Math.ceil((top + 1) / PER_ROW) + 1));
}
function open(what: typeof section.value) {
  section.value = what;
  if (what !== "mode") fillLevels();
  menu.value!.showModal();
}
// the levels listed are those of the play and difficulty on show, which can change while open
watch([play, mode], () => menu.value?.open && section.value !== "mode" && fillLevels());
async function copyLink() {
  menu.value!.close();
  try {
    await navigator.clipboard.writeText(location.href);
    say(() => t("header.copied"), "good");
  } catch {
    say(() => t("header.copyFailed"), "bad");
  }
}
/** play together: open a room and pass its link on, or leave the one open */
function together() {
  if (coop.value !== "off") return leave();
  void host(async (url) => {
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
  });
}
function toggleToday() {
  menu.value!.close();
  toggleDaily();
}
function pick(n: number) {
  menu.value!.close();
  setLevel(n);
}
</script>

<template>
  <header>
    <div class="bar">
      <button
        v-if="compact"
        class="menu"
        :title="t('header.gameMode')"
        aria-haspopup="dialog"
        @click="open('both')"
      >
        <span v-if="day" class="label"
          >{{ t("daily.title") }} · {{ t(`play.${play}`) }} ·
          {{ t("daily.progress", { n: daily.solved.length }) }}</span
        >
        <span v-else class="label"
          >{{ t(`play.${play}`) }} · {{ t(`mode.${mode}`) }} ·
          <span :class="{ done: done === 1, helped: done === 2 }"
            >{{ t("header.level", { n: level })
            }}<component :is="MARK[done]" v-if="done" :size="14" /></span
        ></span>
        <!-- today's puzzles wait inside this menu -->
        <span v-if="!day && daily.todayLeft" class="dot" :title="t('daily.waiting')"></span>
        <ChevronDown :size="16" />
      </button>
      <template v-else>
        <h1>{{ t("titleA") }}<span>{{ t("titleB") }}</span></h1>
        <button
          class="mode"
          :title="t('header.gameMode')"
          aria-haspopup="dialog"
          @click="open('mode')"
        >
          <template v-if="day">{{ t("daily.title") }} · {{ t(`play.${play}`) }}</template>
          <template v-else>{{ t(`play.${play}`) }} · {{ t(`mode.${mode}`) }}</template>
          <ChevronDown :size="16" />
        </button>
        <!-- a daily puzzle has no levels around it: how much of the day is done instead -->
        <div v-if="day" class="level day">
          {{ t("daily.progress", { n: daily.solved.length }) }} ·
          {{ t("daily.streak", { n: daily.streak }) }}
        </div>
        <div v-else class="level">
          <button :aria-label="t('header.prev')" :disabled="level <= 1" @click="prevLevel">
            <ChevronLeft :size="18" />
          </button>
          <button
            class="pick"
            :class="{ done: done === 1, helped: done === 2 }"
            :title="t('header.pick')"
            aria-haspopup="dialog"
            @click="open('levels')"
          >
            {{ t("header.level", { n: level })
            }}<component :is="MARK[done]" v-if="done" :size="15" />
          </button>
          <button :aria-label="t('header.next')" @click="nextLevel">
            <ChevronRight :size="18" />
          </button>
        </div>
      </template>
      <button
        v-if="!compact"
        class="today"
        :aria-pressed="!!day"
        :aria-label="
          day
            ? t('tools.backToLevels')
            : daily.todayLeft
              ? `${t('daily.open')} · ${t('daily.waiting')}`
              : t('daily.open')
        "
        :title="t(day ? 'tools.backToLevels' : 'daily.open')"
        @click="toggleDaily"
      >
        <CalendarDays :size="18" /><span v-if="!day && daily.todayLeft" class="dot"></span>
      </button>
      <!-- playing together is draw play only -->
      <button
        v-if="play === 'draw' || coop !== 'off'"
        class="together"
        :aria-pressed="coop !== 'off'"
        :aria-label="t(coop === 'off' ? 'coop.invite' : 'coop.leave')"
        :title="t(coop === 'off' ? 'coop.invite' : 'coop.leave')"
        @click="together"
      >
        <Users :size="18" />
      </button>
      <SettingsButton />
      <!-- the rules sit under the question panel unless room is short; then they are here -->
      <button
        v-if="compact"
        class="help"
        :aria-label="t('panel.rules')"
        :title="t('panel.rules')"
        aria-haspopup="dialog"
        @click="rules!.showModal()"
      >
        <CircleQuestionMark :size="18" />
      </button>
    </div>
    <dialog ref="rules" :aria-label="t('panel.rules')" @click.self="rules!.close()">
      <div class="box">
        <div class="body">
          <h2>{{ t("panel.rules") }}</h2>
          <div class="rules"><RulesList /></div>
        </div>
        <div class="foot">
          <button class="close" @click="rules!.close()">{{ t("settings.done") }}</button>
        </div>
      </div>
    </dialog>
    <!-- a click on the backdrop lands on the dialog itself -->
    <dialog
      ref="menu"
      :aria-label="t(section === 'levels' ? 'header.pick' : 'header.gameMode')"
      @click.self="menu!.close()"
    >
      <div class="box">
        <div class="body">
          <template v-if="section !== 'levels'">
            <h2>{{ t("header.gameMode") }}</h2>
            <button v-if="compact" class="today wide" :aria-pressed="!!day" @click="toggleToday">
              <CalendarDays :size="16" />
              <template v-if="day">{{ t("tools.backToLevels") }}</template>
              <template v-else
                >{{ t("daily.open") }} · {{ t("daily.progress", { n: 3 - daily.todayLeft }) }} ·
                {{ t("daily.streak", { n: daily.streak }) }}</template
              >
              <span v-if="!day && daily.todayLeft" class="dot" :title="t('daily.waiting')"></span>
            </button>
            <!-- two separate choices, each under its own name: one play and one difficulty -->
            <div class="field">
              <span>{{ t("header.playGroup") }}</span>
              <div class="group" role="group" :aria-label="t('header.playGroup')">
                <button
                  v-for="id in PLAYS"
                  :key="id"
                  :aria-pressed="play === id"
                  @click="setPlay(id)"
                >
                  {{ t(`play.${id}`) }}
                  <Check v-if="day && daily.solved.includes(id)" class="done" :size="14" />
                </button>
              </div>
            </div>
            <div class="field">
              <span>{{ t("header.modeGroup") }}</span>
              <div class="group two" role="group" :aria-label="t('header.modeGroup')">
                <button :aria-pressed="mode === 'cube'" @click="setMode('cube')">
                  {{ t("mode.cube") }}
                </button>
                <button
                  :aria-pressed="mode === 'slope'"
                  :disabled="play === 'build'"
                  :title="play === 'build' ? t('header.cubesOnly') : undefined"
                  @click="setMode('slope')"
                >
                  {{ t("mode.slope") }}
                </button>
              </div>
            </div>
          </template>
          <div v-if="section !== 'mode'" class="levels">
            <h2 v-if="section === 'levels'">{{ t(`play.${play}`) }} · {{ t(`mode.${mode}`) }}</h2>
            <!-- progress, and the key to the two marks -->
            <p class="tally">
              <span class="done"
                ><Check :size="14" />{{ t("header.solvedCount", { n: tally[1] }) }}</span
              >
              <span class="helped"
                ><Contrast :size="14" />{{ t("header.helpedCount", { n: tally[2] }) }}</span
              >
            </p>
            <ol>
              <li v-for="l in levels" :key="l.n">
                <button
                  :class="{ done: l.done === 1, helped: l.done === 2 }"
                  :aria-current="l.n === level || undefined"
                  :aria-label="
                    l.done
                      ? t('header.levelDone', { n: l.n, mark: markName(l.done) })
                      : t('header.level', { n: l.n })
                  "
                  @click="pick(l.n)"
                >
                  {{ l.n }}<component :is="MARK[l.done]" v-if="l.done" class="mark" :size="11" />
                </button>
              </li>
            </ol>
            <button class="more" @click="more(4)">
              {{ t("header.more") }}<ChevronDown :size="16" />
            </button>
            <button class="more" @click="copyLink">
              <Link :size="16" />{{ t(day ? "header.copyDaily" : "header.copyLink", { n: level }) }}
            </button>
          </div>
        </div>
        <!-- outside the scrolling part, so it stays in reach under a long list of levels -->
        <div v-if="section !== 'levels'" class="foot">
          <button class="close" @click="menu!.close()">{{ t("settings.done") }}</button>
        </div>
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
/* the plays stack, one per row; the two difficulties share a row */
.group {
  display: grid;
  gap: 6px;
}
.group.two {
  grid-template-columns: 1fr 1fr;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--muted);
}
.box {
  width: min(356px, 92vw);
  max-height: 80dvh;
  display: flex;
  flex-direction: column;
}
.body {
  min-height: 0;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.box .rules {
  margin-top: 0;
  color: var(--ink);
  font-size: 14px;
}
.help {
  padding: 7px 10px;
}
.foot {
  padding: 8px 16px 16px;
}
.foot button {
  width: 100%;
}
h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
}
/* the one button of compact mode: where we are, and the way to everything else */
.menu {
  flex: 1;
  min-width: 0;
  max-width: 480px;
  justify-content: space-between;
}
.menu .label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* an inline icon sits on the text's baseline, which lifts it above the middle of the letters */
.menu .label svg {
  vertical-align: -2px;
  margin-left: 3px;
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
/* the calendar: today's three puzzles; a dot while some are still to do */
.today {
  position: relative;
  padding: 7px 10px;
}
.together {
  padding: 7px 10px;
}
.today.wide {
  justify-content: flex-start;
  gap: 6px;
}
.dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
}
.menu {
  position: relative;
}
.level.day {
  font-size: 14px;
  color: var(--muted);
}
.levels {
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
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}
.tally span {
  display: flex;
  align-items: center;
  gap: 4px;
}
.levels h2 {
  margin-bottom: 6px;
}
ol {
  list-style: none;
  margin: 0;
  /* the dialog scrolls once there are many rows; the padding keeps the current level's ring unclipped */
  padding: 3px;
  display: grid;
  /* the columns share the dialog's width, so no empty strip is left beside them */
  grid-template-columns: repeat(6, 1fr);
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
@media (max-height: 500px) {
  .bar {
    padding-block: 6px;
  }
}
@media (max-width: 720px) {
  .bar {
    padding: 8px 10px;
    gap: 6px 8px;
  }
  .help {
    padding: 5px 8px;
  }
}
</style>
