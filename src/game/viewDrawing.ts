import type { Pt, Views } from "./types";
import { gridEdges } from "./views";

/* Lines drawn on the three view grids (reverse play). A piece is keyed "view:x1,y1,x2,y2" in
   that view's grid units: a unit grid edge, or half a cell diagonal (corner ↔ cell centre). */

export const VIEW_NAMES = ["top", "front", "side"] as const;
export type ViewName = (typeof VIEW_NAMES)[number];

const key = (view: ViewName, x1: number, y1: number, x2: number, y2: number) =>
  x1 > x2 || (x1 === x2 && y1 > y2)
    ? `${view}:${x2},${y2},${x1},${y1}`
    : `${view}:${x1},${y1},${x2},${y2}`;

export function parseViewSeg(k: string): { view: ViewName; seg: [number, number, number, number] } {
  const [view, rest] = k.split(":");
  return {
    view: view as ViewName,
    seg: rest.split(",").map(Number) as [number, number, number, number],
  };
}

/** every line piece of the three views */
export function viewSolution(v: Views): Set<string> {
  const out = new Set<string>();
  for (const name of VIEW_NAMES) for (const s of gridEdges(v[name]).segs) out.add(key(name, ...s));
  return out;
}

/** pieces of the straight line p→q between grid points; null when the direction is not allowed */
export function viewUnits(view: ViewName, p: Pt, q: Pt, allowDiagonal: boolean): string[] | null {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  if (!n) return null;
  const diagonal = dx !== 0 && dy !== 0;
  if (diagonal && (!allowDiagonal || Math.abs(dx) !== Math.abs(dy))) return null;
  const step = diagonal ? 0.5 : 1;
  const sx = Math.sign(dx) * step;
  const sy = Math.sign(dy) * step;
  const out: string[] = [];
  for (let i = 0; i < n / step; i++)
    out.push(key(view, p[0] + sx * i, p[1] + sy * i, p[0] + sx * (i + 1), p[1] + sy * (i + 1)));
  return out;
}

/** the drawn piece of `view` whose midpoint is within reach of a grid position */
export function viewSegNear(segs: Iterable<string>, view: ViewName, x: number, y: number) {
  let hit: string | null = null;
  let bd = 0.35;
  for (const k of segs) {
    const s = parseViewSeg(k);
    if (s.view !== view) continue;
    const d = Math.hypot((s.seg[0] + s.seg[2]) / 2 - x, (s.seg[1] + s.seg[3]) / 2 - y);
    if (d < bd) {
      bd = d;
      hit = k;
    }
  }
  return hit;
}
