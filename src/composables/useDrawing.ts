import { centred, diff, onBoard, segmentNear } from "../game/board";
import { unitsBetween } from "../game/lattice";
import type { Pt } from "../game/types";
import { createLineSheet } from "./lineSheet";
import { level, say, sol } from "./useGame";

// Draw play: the isometric line drawing on the dot board
const sheet = createLineSheet("draw", {
  diff: (mine) => diff(sol.value.segs, mine),
  answer: () => centred(sol.value.segs),
  // a drawing saved when the board had more dots may hang over the edge: move it mid-board
  tidy: (keys) => (onBoard(keys) ? keys : centred(new Set(keys)).keys),
  note: "拖曳可以旋轉，點兩下還原。",
  // the first puzzle shows how it is done
  trace: () => level.value === 1,
});

function drawLine(from: Pt, to: Pt) {
  const units = unitsBetween(from, to);
  if (units) sheet.add(units);
  else say("這個方向畫不出來。線要沿著點陣的三個方向，或斜坡的兩個斜向。", "bad");
}
const eraseAt = (x: number, y: number) => sheet.erase(segmentNear(sheet.mine.value, x, y));

export const useDrawing = () => ({ ...sheet, drawLine, eraseAt });
