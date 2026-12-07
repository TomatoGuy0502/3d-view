import { computed } from "vue";
import { viewSolution } from "../game/viewDrawing";
import { views } from "../game/views";
import { t } from "../i18n";
import { createLineSheet } from "./lineSheet";
import { level, puzzle } from "./useGame";

// Reverse play: the lines of the three views, drawn on grids of the right size
const solution = computed(() => viewSolution(views(puzzle.value)));
const sheet = createLineSheet("reverse", {
  diff: (mine) => ({
    extra: new Set([...mine].filter((k) => !solution.value.has(k))),
    missing: [...solution.value].filter((k) => !mine.has(k)),
  }),
  answer: () => ({ keys: [...solution.value] }),
  note: () => t("msg.noteReverse"),
  // the first puzzle shows how it is done
  trace: () => level.value === 1,
});

export const useReverse = () => sheet;
