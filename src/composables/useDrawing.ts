import { centred, diff, onBoard } from "../game/board";
import { t } from "../i18n";
import { createLineSheet } from "./lineSheet";
import { level, sol } from "./useGame";

// Draw play: the isometric line drawing on the dot board
const sheet = createLineSheet("draw", {
  diff: (mine) => diff(sol.value.segs, mine),
  answer: () => centred(sol.value.segs),
  // a drawing saved when the board had more dots may hang over the edge: move it mid-board
  tidy: (keys) => (onBoard(keys) ? keys : centred(new Set(keys)).keys),
  note: () => t("msg.noteDraw"),
  // the first puzzle shows how it is done
  trace: () => level.value === 1,
});

export const useDrawing = () => sheet;
