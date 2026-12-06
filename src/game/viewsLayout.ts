import type { Views } from "./types";

const PAD = 0.4;

/**
 * Where the three views sit on one sheet, in grid units. Default: top above front, side to the
 * right (how they are drawn on paper). `row`: all three side by side, for short wide spaces.
 */
export function viewsLayout({ W, D, H }: Pick<Views, "W" | "D" | "H">, row = false) {
  if (row) {
    const GAP = 0.8;
    const tall = Math.max(D, H);
    const front = PAD + W + GAP;
    return {
      viewBox: `0 0 ${front + W + GAP + D + PAD} ${tall + PAD * 2 + 0.5}`,
      top: { ox: PAD, oy: PAD + tall - D, view: "top" },
      front: { ox: front, oy: PAD + tall - H, view: "front" },
      side: { ox: front + W + GAP, oy: PAD + tall - H, view: "side" },
    };
  }
  const GAP = 1.3;
  const low = PAD + D + GAP;
  return {
    viewBox: `0 0 ${W + GAP + D + PAD * 2} ${low + H + PAD + 0.5}`,
    top: { ox: PAD, oy: PAD, view: "top" },
    front: { ox: PAD, oy: low, view: "front" },
    side: { ox: PAD + W + GAP, oy: low, view: "side" },
  };
}
