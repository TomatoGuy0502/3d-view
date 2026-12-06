import { blank, maxTh, th } from "./model";
import type { Model, Slope } from "./types";
import { frontCol, gridEdges, topCol, views, viewSig } from "./views";

/** How many shapes share these three views (stops at 2; over the node cap counts as 2) */
export function countSolutions(m: Model, allowSlope: boolean, cap: number): number {
  const H = maxTh(m);
  const target = viewSig(views(m));
  const { W, D } = m;
  const fmax: number[] = [];
  const smax: number[] = [];
  for (let x = 0; x < W; x++) {
    let v = 0;
    for (let y = 0; y < D; y++) v = Math.max(v, th(m, x, y));
    fmax.push(v);
  }
  for (let y = 0; y < D; y++) {
    let v = 0;
    for (let x = 0; x < W; x++) v = Math.max(v, th(m, x, y));
    smax.push(v);
  }
  const colSig = (mm: Model, x: number) =>
    gridEdges([frontCol(mm, x, H)]).sig + "|" + gridEdges([topCol(mm, x)]).sig;
  const partial = (mm: Model, k: number) => {
    const t = [];
    for (let x = 0; x <= k; x++) t.push(topCol(mm, x));
    return gridEdges(t).sig;
  };

  // per column: every stack arrangement that reproduces that column's front + top strips
  const g = blank(W, D);
  const cands: [number[], Slope[]][][] = [];
  for (let x = 0; x < W; x++) {
    const want = colSig(m, x);
    const list: [number[], Slope[]][] = [];
    let over = false;
    const rec = (y: number): void => {
      if (over) return;
      if (y === D) {
        if (colSig(g, x) === want) {
          list.push([g.h[x].slice(), g.s[x].slice()]);
          if (list.length > 4000) over = true;
        }
        return;
      }
      if (!th(m, x, y)) {
        g.h[x][y] = 0;
        g.s[x][y] = "";
        rec(y + 1);
        return;
      }
      const ub = Math.min(fmax[x], smax[y]);
      for (let k = 1; k <= ub; k++) {
        g.h[x][y] = k;
        g.s[x][y] = "";
        rec(y + 1);
      }
      if (allowSlope)
        for (const sl of ["R", "F"] as const)
          for (let k = 0; k < ub; k++) {
            g.h[x][y] = k;
            g.s[x][y] = sl;
            rec(y + 1);
          }
    };
    rec(0);
    if (over) return 2;
    cands.push(list);
    g.h[x].fill(0);
    g.s[x].fill("");
  }

  const pt: string[] = [];
  for (let x = 0; x < W; x++) pt.push(partial(m, x));
  let count = 0;
  let nodes = 0;
  const rec = (x: number): void => {
    if (count > 1 || nodes > cap) return;
    if (x === W) {
      if (viewSig(views(g)) === target) count++;
      return;
    }
    for (const [hh, ss] of cands[x]) {
      nodes++;
      g.h[x] = hh;
      g.s[x] = ss;
      if (partial(g, x) === pt[x]) rec(x + 1);
      if (count > 1 || nodes > cap) return;
    }
  };
  rec(0);
  return nodes > cap ? 2 : count;
}
