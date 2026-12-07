import { shallowRef } from "vue";
import type { Pt } from "../game/types";
import type { createLineSheet } from "./lineSheet";
import { tool } from "./useGame";
import { buzz } from "./useHaptics";

/** What a board tells a stroke, in its own terms: its dots (`D`) and where the pointer is */
export interface Pen<D> {
  /** the dot a stroke starts from and the pointer position, or null off the board */
  start(ev: PointerEvent): { dot: D; at: Pt } | null;
  /** the pointer position, and the dot it is close enough to (null: none) */
  reach(ev: PointerEvent, from: D): { dot: D | null; at: Pt };
  /** the pieces of the straight line from → to; null when that line cannot be drawn */
  line(from: D, to: D): string[] | null;
  /** the drawn piece under the pointer, to erase */
  piece(ev: PointerEvent): string | null;
}

/**
 * A press, drag and release on a line board: draws a line to each dot the pointer reaches, or
 * erases what it passes over (eraser tool or right button). One undo step per stroke; a stroke
 * that solves the sheet ends there.
 */
export function useStroke<D>(sheet: ReturnType<typeof createLineSheet>, pen: Pen<D>) {
  /** the line being drawn: from the last dot reached to the pointer at `at` */
  const drag = shallowRef<{ from: D; at: Pt } | null>(null);
  let stroke: ReturnType<typeof sheet.stroke> | null = null;
  let erasing = false;

  function end() {
    stroke = null;
    drag.value = null;
    erasing = false;
  }
  function move(ev: PointerEvent) {
    if (!stroke) return;
    if (erasing) return stroke.erase(pen.piece(ev));
    if (!drag.value) return;
    const { from } = drag.value;
    const { dot, at } = pen.reach(ev, from);
    const units = dot === null ? null : pen.line(from, dot);
    drag.value = { from: units ? dot! : from, at };
    if (!units) return;
    stroke.add(units);
    buzz();
    if (sheet.solved.value) end();
  }

  return {
    drag,
    /** pointer down; false when the sheet is solved and takes no strokes */
    down(ev: PointerEvent): boolean {
      if (sheet.solved.value) return false;
      (ev.currentTarget as Element).setPointerCapture(ev.pointerId);
      stroke = sheet.stroke();
      if (tool.value === "erase" || ev.button === 2) {
        erasing = true;
        stroke.erase(pen.piece(ev));
      } else {
        const s = pen.start(ev);
        drag.value = s && { from: s.dot, at: s.at };
      }
      return true;
    },
    move,
    up(ev: PointerEvent) {
      move(ev); // the release point counts even if no move event preceded it
      end();
    },
    cancel: end,
  };
}
