import { computed } from "vue";
import type { Pt } from "../game/types";
import { type ViewName, viewSegNear, viewSolution, viewUnits } from "../game/viewDrawing";
import { views } from "../game/views";
import { createLineSheet } from "./lineSheet";
import { level, mode, puzzle, say } from "./useGame";

// Reverse play: the lines of the three views, drawn on grids of the right size
const solution = computed(() => viewSolution(views(puzzle.value)));
const sheet = createLineSheet("reverse", {
  diff: (mine) => ({
    extra: new Set([...mine].filter((k) => !solution.value.has(k))),
    missing: [...solution.value].filter((k) => !mine.has(k)),
  }),
  answer: () => ({ keys: [...solution.value] }),
  note: "題目的立體圖可以拖曳旋轉，點兩下還原。",
  // the first puzzle shows how it is done
  trace: () => level.value === 1,
});

function drawLine(view: ViewName, from: Pt, to: Pt) {
  const units = viewUnits(view, from, to, mode.value === "slope");
  if (units) sheet.add(units);
  else
    say(
      mode.value === "slope" ? "線只能畫橫的、直的，或 45° 斜線。" : "線只能畫橫的或直的。",
      "bad",
    );
}
const eraseAt = (view: ViewName, x: number, y: number) =>
  sheet.erase(viewSegNear(sheet.mine.value, view, x, y));

export const useReverse = () => ({ ...sheet, drawLine, eraseAt });
