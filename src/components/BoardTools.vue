<script setup lang="ts">
import { Box, ChevronRight, Eraser, Eye, Lightbulb, Pencil, RotateCcw, Undo2 } from "@lucide/vue";
import { computed } from "vue";
import { useBuild } from "../composables/useBuild";
import { useDrawing } from "../composables/useDrawing";
import { useGame } from "../composables/useGame";
import { useReverse } from "../composables/useReverse";

/** One toolbar for whichever play is active: every play offers the same four actions */
const { play, tool, message, nextLevel } = useGame();
const sheets = { draw: useDrawing(), reverse: useReverse(), build: useBuild() };
const sheet = computed(() => sheets[play.value]);
/** a solved board only offers "clear" */
const locked = computed(() => sheet.value.solved.value);
</script>

<template>
  <div class="tools">
    <!-- the four on the left are icons alone on a phone; their labels stay for screen readers -->
    <button class="icon" :aria-pressed="tool === 'draw'" :disabled="locked" @click="tool = 'draw'">
      <component :is="play === 'build' ? Box : Pencil" :size="16" />
      <span>{{ play === "build" ? "放積木" : "畫線" }}</span>
    </button>
    <button
      class="icon"
      :aria-pressed="tool === 'erase'"
      :disabled="locked"
      title="按滑鼠右鍵也可以擦掉"
      @click="tool = 'erase'"
    >
      <Eraser :size="16" />
      <span>{{ play === "build" ? "拿掉" : "橡皮擦" }}</span>
    </button>
    <button class="icon" :disabled="locked" @click="sheet.undo()">
      <Undo2 :size="16" /><span>復原</span>
    </button>
    <button class="icon" @click="sheet.clear()"><RotateCcw :size="16" /><span>清空</span></button>
    <span class="spacer"></span>
    <button :disabled="locked" @click="sheet.hint()"><Lightbulb :size="16" />提示</button>
    <button :disabled="locked" @click="sheet.reveal()"><Eye :size="16" />看答案</button>
  </div>
  <div class="msg" :class="message.kind">
    <span aria-live="polite">{{ message.text }}</span>
    <!-- right under the thumb once a puzzle is solved, rather than up in the top bar -->
    <button v-if="locked" class="next" @click="nextLevel">下一題<ChevronRight :size="16" /></button>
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
/* six buttons with icons fit the panel's one row only with a little less padding */
@media (min-width: 721px) {
  .tools button {
    padding-inline: 10px;
  }
}
@media (max-width: 720px) {
  .tools {
    gap: 5px;
    margin-top: 8px;
  }
  /* six buttons must fit one row of a phone: the four tools show their icon only (the label
     is hidden from sight, not from screen readers), the two helps their label only */
  .tools svg {
    display: none;
  }
  .icon svg {
    display: block;
    width: 18px;
    height: 18px;
  }
  .icon span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .icon {
    position: relative;
    min-width: 40px;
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
