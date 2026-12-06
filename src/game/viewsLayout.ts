import type { Views } from "./types";

const GAP = 1.3;
const PAD = 0.4;

/** Where the three views sit on one sheet, in grid units: top above front, side to the right */
export function viewsLayout({ W, D, H }: Pick<Views, "W" | "D" | "H">) {
  const low = PAD + D + GAP;
  return {
    viewBox: `0 0 ${W + GAP + D + PAD * 2} ${low + H + PAD + 0.5}`,
    top: { ox: PAD, oy: PAD, label: "上視圖" },
    front: { ox: PAD, oy: low, label: "前視圖" },
    side: { ox: PAD + W + GAP, oy: low, label: "右視圖" },
  };
}
