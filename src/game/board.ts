import { bestShift, normalize, segEnds, shiftKey } from "./lattice";
import type { Pt } from "./types";

/* The dot board. Screen position of lattice point (a,b) is ((a+b)·C, (a−b)/2);
   dots sit at columns k=a+b (0..KX) and half-rows m=a−b (0..MY) of equal parity. */

export const C = Math.sqrt(3) / 2;
export const KX = 10;
export const MY = 20;

export const toScreen = (a: number, b: number): Pt => [(a + b) * C, (a - b) / 2];
const fromKM = (k: number, m: number): Pt => [(k + m) / 2, (k - m) / 2];

/** lattice point of the dot closest to a screen position */
export function nearestDot(x: number, y: number): Pt {
  let best: Pt = [0, 0];
  let bd = Infinity;
  const k0 = Math.round(x / C);
  for (let k = Math.max(0, k0 - 1); k <= Math.min(KX, k0 + 1); k++) {
    let m = Math.round(y * 2);
    if ((m - k) % 2 !== 0) m += y * 2 > m ? 1 : -1;
    for (const mm of [m - 2, m, m + 2]) {
      if (mm < 0 || mm > MY) continue;
      const d = Math.hypot(k * C - x, mm / 2 - y);
      if (d < bd) {
        bd = d;
        best = fromKM(k, mm);
      }
    }
  }
  return best;
}

/** the drawn segment whose midpoint is within reach of a screen position */
export function segmentNear(segs: Iterable<string>, x: number, y: number): string | null {
  let hit: string | null = null;
  let bd = 0.3;
  for (const k of segs) {
    const [p, q] = segEnds(k);
    const A = toScreen(...p);
    const B = toScreen(...q);
    const d = Math.hypot((A[0] + B[0]) / 2 - x, (A[1] + B[1]) / 2 - y);
    if (d < bd) {
      bd = d;
      hit = k;
    }
  }
  return hit;
}

/** the solution placed mid-board; `shift` maps solution coordinates to board coordinates */
export function centred(sol: Set<string>): { keys: string[]; shift: Pt } {
  const n = normalize(sol);
  const ks: number[] = [];
  const ms: number[] = [];
  for (const k of n.set)
    for (const [a, b] of segEnds(k)) {
      ks.push(a + b);
      ms.push(a - b);
    }
  const kc = Math.round((KX - (Math.max(...ks) + Math.min(...ks))) / 2);
  const mc = Math.round((MY - (Math.max(...ms) + Math.min(...ms))) / 2);
  const da = Math.round((kc + mc) / 2);
  const db = Math.round((kc - mc) / 2);
  return { keys: [...n.set].map((k) => shiftKey(k, da, db)), shift: [da - n.ma, db - n.mb] };
}

export interface Diff {
  shift: Pt;
  extra: Set<string>;
  missing: string[];
}

/** Compare a drawing with the solution, wherever on the board it was drawn */
export function diff(sol: Set<string>, mine: Set<string>): Diff {
  const shift = bestShift(sol, mine) ?? [0, 0];
  const placed = new Set([...sol].map((k) => shiftKey(k, shift[0], shift[1])));
  return {
    shift,
    extra: new Set([...mine].filter((k) => !placed.has(k))),
    missing: [...placed].filter((k) => !mine.has(k)),
  };
}
