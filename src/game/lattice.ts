import type { Pt } from "./types";

/* Isometric lattice: point (a,b) = (x−z, y+z). A unit segment is keyed "a,b,dirIndex". */

/** three grid directions, then the two slope directions */
export const DIRS: readonly Pt[] = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [2, -1],
  [-1, 2],
];

const parse = (key: string) => key.split(",").map(Number) as [number, number, number];

export function segKey(p: Pt, q: Pt): string | null {
  const da = q[0] - p[0];
  const db = q[1] - p[1];
  for (let i = 0; i < DIRS.length; i++) {
    const d = DIRS[i];
    if (da === d[0] && db === d[1]) return p[0] + "," + p[1] + "," + i;
    if (da === -d[0] && db === -d[1]) return q[0] + "," + q[1] + "," + i;
  }
  return null;
}

export function segEnds(key: string): [Pt, Pt] {
  const [a, b, d] = parse(key);
  const v = DIRS[d];
  return [
    [a, b],
    [a + v[0], b + v[1]],
  ];
}

export const segDir = (key: string): number => parse(key)[2];

export const shiftKey = (k: string, da: number, db: number): string => {
  const [a, b, d] = parse(k);
  return a + da + "," + (b + db) + "," + d;
};

/** unit segments of the straight line p→q, or null when it is not along a drawable direction */
export function unitsBetween(p: Pt, q: Pt): string[] | null {
  const da = q[0] - p[0];
  const db = q[1] - p[1];
  if (da === 0 && db === 0) return null;
  for (const d of DIRS) {
    if (da * d[1] - db * d[0] !== 0) continue;
    const n = d[0] ? da / d[0] : db / d[1];
    if (!Number.isInteger(n)) continue;
    const sg = Math.sign(n);
    const out: string[] = [];
    for (let i = 0; i < Math.abs(n); i++)
      out.push(
        segKey(
          [p[0] + sg * d[0] * i, p[1] + sg * d[1] * i],
          [p[0] + sg * d[0] * (i + 1), p[1] + sg * d[1] * (i + 1)],
        )!,
      );
    return out;
  }
  return null;
}

/** translate so the smallest a and b are 0 */
export function normalize(set: Iterable<string>): { set: Set<string>; ma: number; mb: number } {
  let ma = Infinity;
  let mb = Infinity;
  for (const k of set)
    for (const [a, b] of segEnds(k)) {
      ma = Math.min(ma, a);
      mb = Math.min(mb, b);
    }
  const out = new Set<string>();
  for (const k of set) out.add(shiftKey(k, -ma, -mb));
  return { set: out, ma, mb };
}

/** best translation of the solution onto the player's drawing (most matching segments) */
export function bestShift(sol: Iterable<string>, mine: Iterable<string>): Pt | null {
  const votes = new Map<string, number>();
  const solP = [...sol].map(parse);
  for (const m of mine) {
    const [ma, mb, md] = parse(m);
    for (const [sa, sb, sd] of solP) {
      if (sd !== md) continue;
      const k = ma - sa + "," + (mb - sb);
      votes.set(k, (votes.get(k) ?? 0) + 1);
    }
  }
  let best: string | null = null;
  let bv = -1;
  for (const [k, v] of votes)
    if (v > bv) {
      bv = v;
      best = k;
    }
  return best ? (best.split(",").map(Number) as Pt) : null;
}
