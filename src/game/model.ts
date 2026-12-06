import type { Model, Slope } from "./types";

export const blank = (W: number, D: number): Model => ({
  W,
  D,
  h: Array.from({ length: W }, () => Array<number>(D).fill(0)),
  s: Array.from({ length: W }, () => Array<Slope>(D).fill("")),
});

/** total height of a column, wedge included */
export const th = (m: Model, x: number, y: number): number => m.h[x][y] + (m.s[x][y] ? 1 : 0);

export function maxTh(m: Model): number {
  let H = 0;
  for (let x = 0; x < m.W; x++) for (let y = 0; y < m.D; y++) H = Math.max(H, th(m, x, y));
  return H;
}

/** all occupied columns form one 4-connected group */
export function connected(m: Model): boolean {
  const seen = new Set<string>();
  let start: [number, number] | null = null;
  let total = 0;
  for (let x = 0; x < m.W; x++)
    for (let y = 0; y < m.D; y++)
      if (th(m, x, y)) {
        total++;
        start ??= [x, y];
      }
  if (!start) return false;
  const st = [start];
  seen.add(start.join());
  while (st.length) {
    const [x, y] = st.pop()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.D || !th(m, nx, ny)) continue;
      const k = nx + "," + ny;
      if (!seen.has(k)) {
        seen.add(k);
        st.push([nx, ny]);
      }
    }
  }
  return seen.size === total;
}

/** no empty row or column, so the bounding box is exactly W×D */
export function tight(m: Model): boolean {
  for (let x = 0; x < m.W; x++) if (!m.h[x].some((_, y) => th(m, x, y))) return false;
  for (let y = 0; y < m.D; y++) if (!m.h.some((_, x) => th(m, x, y))) return false;
  return true;
}

/** the model cut down to its occupied bounding box, or null when empty */
export function trim(m: Model): Model | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = 0; x < m.W; x++)
    for (let y = 0; y < m.D; y++)
      if (th(m, x, y)) {
        xs.push(x);
        ys.push(y);
      }
  if (!xs.length) return null;
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const out = blank(Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1);
  for (let x = 0; x < out.W; x++)
    for (let y = 0; y < out.D; y++) {
      out.h[x][y] = m.h[x0 + x][y0 + y];
      out.s[x][y] = m.s[x0 + x][y0 + y];
    }
  return out;
}

/**
 * True when the top of every column can be seen from the isometric viewpoint, so the picture
 * alone tells every height.
 * shortcut: sampled visibility, not a proof that the picture has one reading; upgrade to a
 * brute-force uniqueness search if players report a reverse puzzle with two valid answers.
 */
export function topsVisible(m: Model): boolean {
  const inside = (X: number, Y: number, Z: number) => {
    const x = Math.floor(X);
    const y = Math.floor(Y);
    if (x < 0 || y < 0 || x >= m.W || y >= m.D) return false;
    const h = m.h[x][y];
    const s = m.s[x][y];
    if (Z < h) return true;
    return !!s && Z < h + (s === "R" ? 1 - (X - x) : Y - y);
  };
  const far = m.W + m.D;
  const S = [0.2, 0.5, 0.8];
  for (let x = 0; x < m.W; x++)
    for (let y = 0; y < m.D; y++) {
      if (!th(m, x, y)) continue;
      const s = m.s[x][y];
      const seen = S.some((u) =>
        S.some((v) => {
          const z = m.h[x][y] + (s === "R" ? 1 - u : s === "F" ? v : 0);
          // walk toward the viewer: (x+t, y−t, z+t) projects onto the same screen point
          for (let t = 0.05; t < far; t += 0.05)
            if (inside(x + u + t, y + v - t, z + t)) return false;
          return true;
        }),
      );
      if (!seen) return false;
    }
  return true;
}
