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
