import { dayNumber } from "./day";
import { isoSolve } from "./iso";
import { segDir } from "./lattice";
import { blank, connected, maxTh, tight, topsVisible } from "./model";
import { countSolutions } from "./solver";
import type { Mode, Model, Play } from "./types";

/** mulberry32: small seeded PRNG so every (mode, level) always gives the same puzzle */
function rng32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic puzzle for a level; prefers shapes whose three views have a unique answer.
 * `accept` adds a requirement; `salt` starts a different random sequence for the same level.
 */
export function generate(
  mode: Mode,
  level: number,
  accept?: (m: Model) => boolean,
  salt = 0,
): Model {
  const slope = mode === "slope";
  const r = rng32(level * 7919 + (slope ? 90001 : 13) + salt);
  const ri = (n: number) => Math.floor(r() * n);
  let n: number;
  let H: number;
  if (slope) {
    n = level <= 3 ? 2 : 3;
    H = level <= 3 ? 2 : 3;
  } else {
    n = level <= 2 ? 2 : level <= 8 ? 3 : 4;
    H = level <= 4 ? 2 : level <= 12 ? 3 : 4;
  }
  let last: Model | null = null;
  for (let t = 0; t < 800; t++) {
    let W = n - (n > 2 && r() < 0.3 ? 1 : 0);
    let D = n - (n > 2 && r() < 0.3 ? 1 : 0);
    if (slope && level > 10 && r() < 0.5) {
      if (r() < 0.5) W = 4;
      else D = 4;
    }
    const m = blank(W, D);
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) m.h[x][y] = r() < 0.22 ? 0 : 1 + ri(H);
    if (slope) {
      if (r() < 0.65) {
        // a run of wedges forming one long ramp
        const along = r() < 0.5 ? "R" : "F";
        const span = along === "R" ? W : D;
        const len = 2 + ri(Math.min(span, H) - 1);
        const base = ri(H - len + 1);
        const p0 = ri(span - len + 1);
        if (along === "R") {
          const y = ri(D);
          for (let i = 0; i < len; i++) {
            m.h[p0 + i][y] = base + len - 1 - i;
            m.s[p0 + i][y] = "R";
          }
        } else {
          const x = ri(W);
          for (let i = 0; i < len; i++) {
            m.h[x][p0 + i] = base + i;
            m.s[x][p0 + i] = "F";
          }
        }
      }
      const extra = ri(level > 5 ? 3 : 2) + (m.s.flat().some((v) => v) ? 0 : 1);
      for (let i = 0; i < extra; i++) {
        const x = ri(W);
        const y = ri(D);
        if (m.s[x][y]) continue;
        m.s[x][y] = r() < 0.5 ? "R" : "F";
        m.h[x][y] = Math.min(m.h[x][y], H - 1);
      }
    } else if (new Set(m.h.flat()).size < 2) continue;
    if (!tight(m) || maxTh(m) < 2 || !connected(m)) continue;
    if (accept && !accept(m)) continue;
    const iso = isoSolve(m);
    if (!iso) continue;
    // slope puzzles must actually show a slanted line
    if (slope && ![...iso.segs].some((k) => segDir(k) >= 3)) continue;
    last = m;
    if (countSolutions(m, slope, 20000) === 1) return m;
  }
  if (!last) throw new Error(`no puzzle for ${mode} ${level}`);
  return last;
}

export const PLAYS: readonly Play[] = ["draw", "reverse", "build"];

/**
 * The puzzle of one play at one level. Each play has its own sequence, and a later play never
 * repeats the shape an earlier play has at the same level (draw keeps the original puzzles).
 */
export function puzzleFor(play: Play, mode: Mode, level: number, salt = 0): Model {
  const taken: string[] = [];
  for (const [i, p] of PLAYS.entries()) {
    const m = generate(
      mode,
      level,
      // a picture must show every column's top, or the views could not be worked out from it
      (c) => (p !== "reverse" || topsVisible(c)) && !taken.includes(JSON.stringify(c)),
      i * 500009 + salt,
    );
    if (p === play) return m;
    taken.push(JSON.stringify(m));
  }
  throw new Error(`unknown play ${play}`);
}

/** the level whose size the daily puzzles take: cubes on a floor up to 3×3, up to 3 high */
const DAILY_LEVEL = 8;

/**
 * The puzzle of one play on one day ("2026-12-07"): the same for everyone that day, in a random
 * sequence of its own, and the three plays never share a shape.
 */
export const dailyPuzzle = (play: Play, day: string): Model =>
  puzzleFor(play, "cube", DAILY_LEVEL, 1_000_003 * dayNumber(day));
