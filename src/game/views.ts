import { maxTh } from "./model";
import type { Cell, Grid, Model, Views } from "./types";

// What surface a straight-on view sees at one sample point (plane id, or null for empty)
function topId(m: Model, x: number, y: number): string | null {
  const h = m.h[x][y];
  const s = m.s[x][y];
  if (s === "R") return "SR" + (h + x + 1);
  if (s === "F") return "SF" + (h - y);
  return h ? "T" + h : null;
}
function frontId(m: Model, x: number, z: number, fx: number, fz: number): string | null {
  for (let y = 0; y < m.D; y++) {
    const h = m.h[x][y];
    const s = m.s[x][y];
    if (z < h) return "F" + y;
    if (z === h && s) {
      if (s === "R") {
        if (fx + fz < 1) return "F" + y;
      } else return "SF" + (h - y);
    }
  }
  return null;
}
function sideId(m: Model, y: number, z: number, fy: number, fz: number): string | null {
  for (let x = m.W - 1; x >= 0; x--) {
    const h = m.h[x][y];
    const s = m.s[x][y];
    if (z < h) return "R" + (x + 1);
    if (z === h && s) {
      if (s === "F") {
        if (fz < fy) return "R" + (x + 1);
      } else return "SR" + (h + x + 1);
    }
  }
  return null;
}

/** bottom, right, top, left quarter of a cell */
const SAMP = [
  [0.5, 0.2],
  [0.8, 0.5],
  [0.5, 0.8],
  [0.2, 0.5],
];

export const topCol = (m: Model, x: number): Cell[] =>
  m.h[x].map((_, y) => {
    const v = topId(m, x, y);
    return [v, v, v, v];
  });
export const frontCol = (m: Model, x: number, H: number): Cell[] =>
  Array.from({ length: H }, (_, z) => SAMP.map((p) => frontId(m, x, z, p[0], p[1])));
export const sideCol = (m: Model, y: number, H: number): Cell[] =>
  Array.from({ length: H }, (_, z) => SAMP.map((p) => sideId(m, y, z, p[0], p[1])));

export function views(m: Model): Views {
  const H = maxTh(m);
  const top: Grid = [];
  const front: Grid = [];
  const side: Grid = [];
  for (let x = 0; x < m.W; x++) {
    top.push(topCol(m, x));
    front.push(frontCol(m, x, H));
  }
  for (let y = 0; y < m.D; y++) side.push(sideCol(m, y, H));
  return { top, front, side, W: m.W, D: m.D, H };
}

export type EdgeSeg = [number, number, number, number];

/** A line wherever neighbouring regions show different surfaces. `sig` identifies the drawn view. */
export function gridEdges(g: Grid): { segs: EdgeSeg[]; sig: string } {
  const n = g.length;
  const mm = n ? g[0].length : 0;
  const segs: EdgeSeg[] = [];
  let fill = "";
  const at = (i: number, j: number, k: number) =>
    i < 0 || j < 0 || i >= n || j >= mm ? null : g[i][j][k];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < mm; j++) {
      const c = g[i][j];
      const cx = i + 0.5;
      const cy = j + 0.5;
      fill += c.map((v) => (v === null ? 0 : 1)).join("");
      if (c[0] !== c[1]) segs.push([cx, cy, i + 1, j]);
      if (c[1] !== c[2]) segs.push([cx, cy, i + 1, j + 1]);
      if (c[2] !== c[3]) segs.push([cx, cy, i, j + 1]);
      if (c[3] !== c[0]) segs.push([cx, cy, i, j]);
      if (c[0] !== at(i, j - 1, 2)) segs.push([i, j, i + 1, j]);
      if (c[3] !== at(i - 1, j, 1)) segs.push([i, j, i, j + 1]);
      if (j === mm - 1 && c[2] !== null) segs.push([i, j + 1, i + 1, j + 1]);
      if (i === n - 1 && c[1] !== null) segs.push([i + 1, j, i + 1, j + 1]);
    }
  return { segs, sig: n + "x" + mm + ":" + fill + "/" + segs.join(";") };
}

export const viewSig = (v: Views): string =>
  gridEdges(v.top).sig + "|" + gridEdges(v.front).sig + "|" + gridEdges(v.side).sig;
