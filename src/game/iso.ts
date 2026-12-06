import { DIRS } from "./lattice";
import type { Face, FaceType, IsoSolution, Model, Pt } from "./types";

type P3 = [number, number, number];

/** visible faces of the solid, projected onto the isometric lattice */
export function buildFaces(m: Model): Face[] {
  const F: Face[] = [];
  const cube = (x: number, y: number, z: number) =>
    x >= 0 && y >= 0 && x < m.W && y < m.D && z < m.h[x][y];
  const add = (p3: P3[], id: string, type: FaceType, x: number, y: number, z: number) => {
    const pts = p3.map((p): Pt => [p[0] - p[2], p[1] + p[2]]);
    const dep = p3.map((p) => p[0] - p[1] + p[2]);
    const [a1, b1] = pts[0];
    const [a2, b2] = pts[1];
    const [a3, b3] = pts[2];
    const det = (a2 - a1) * (b3 - b1) - (a3 - a1) * (b2 - b1);
    const A = ((dep[1] - dep[0]) * (b3 - b1) - (dep[2] - dep[0]) * (b2 - b1)) / det;
    const B = ((a2 - a1) * (dep[2] - dep[0]) - (a3 - a1) * (dep[1] - dep[0])) / det;
    F.push({
      pts,
      id,
      type,
      col: [x, y],
      d: x - y + z,
      A,
      B,
      K: dep[0] - A * a1 - B * b1,
      sgn: Math.sign(det),
    });
  };
  for (let x = 0; x < m.W; x++)
    for (let y = 0; y < m.D; y++) {
      const h = m.h[x][y];
      const s = m.s[x][y];
      for (let z = 0; z < h; z++) {
        if (!cube(x + 1, y, z))
          add(
            [
              [x + 1, y, z],
              [x + 1, y + 1, z],
              [x + 1, y + 1, z + 1],
              [x + 1, y, z + 1],
            ],
            "R" + (x + 1),
            "right",
            x,
            y,
            z,
          );
        if (!cube(x, y - 1, z))
          add(
            [
              [x, y, z],
              [x + 1, y, z],
              [x + 1, y, z + 1],
              [x, y, z + 1],
            ],
            "F" + y,
            "front",
            x,
            y,
            z,
          );
        if (z === h - 1 && !s)
          add(
            [
              [x, y, z + 1],
              [x + 1, y, z + 1],
              [x + 1, y + 1, z + 1],
              [x, y + 1, z + 1],
            ],
            "T" + (z + 1),
            "top",
            x,
            y,
            z,
          );
      }
      const z = h;
      if (s === "R") {
        add(
          [
            [x, y, z + 1],
            [x, y + 1, z + 1],
            [x + 1, y + 1, z],
            [x + 1, y, z],
          ],
          "SR" + (z + x + 1),
          "slopeR",
          x,
          y,
          z,
        );
        add(
          [
            [x, y, z],
            [x + 1, y, z],
            [x, y, z + 1],
          ],
          "F" + y,
          "front",
          x,
          y,
          z,
        );
      }
      if (s === "F") {
        add(
          [
            [x, y, z],
            [x + 1, y, z],
            [x + 1, y + 1, z + 1],
            [x, y + 1, z + 1],
          ],
          "SF" + (z - y),
          "slopeF",
          x,
          y,
          z,
        );
        add(
          [
            [x + 1, y, z],
            [x + 1, y + 1, z],
            [x + 1, y + 1, z + 1],
          ],
          "R" + (x + 1),
          "right",
          x,
          y,
          z,
        );
      }
    }
  return F;
}

interface Line {
  di: number;
  base: Pt;
  ub: number;
  iv: Pt[];
}

/**
 * The line drawing of the solid seen from above-front-right: every face edge piece whose two
 * sides show different surfaces. Returns null when a line would need off-grid points.
 */
export function isoSolve(m: Model): IsoSolution | null {
  const F = buildFaces(m);
  const EPS = 1e-7;
  const idAt = (a: number, b: number) => {
    let best: string | null = null;
    let bd = -1e9;
    for (const f of F) {
      let inside = true;
      const P = f.pts;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        const q = P[(i + 1) % P.length];
        if (((q[0] - p[0]) * (b - p[1]) - (q[1] - p[1]) * (a - p[0])) * f.sgn < EPS) {
          inside = false;
          break;
        }
      }
      if (inside) {
        const d = f.A * a + f.B * b + f.K;
        if (d > bd + EPS) {
          bd = d;
          best = f.id;
        }
      }
    }
    return best;
  };

  const E = new Map<string, [Pt, Pt]>();
  for (const f of F)
    for (let i = 0; i < f.pts.length; i++) {
      let p = f.pts[i];
      let q = f.pts[(i + 1) % f.pts.length];
      if (p[0] > q[0] || (p[0] === q[0] && p[1] > q[1])) [p, q] = [q, p];
      E.set(p.join() + ";" + q.join(), [p, q]);
    }
  const edges = [...E.values()];
  const lines = new Map<string, Line>();
  for (const [p, q] of edges) {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const L2 = dx * dx + dy * dy;
    // split this edge wherever another edge touches or crosses it
    const ts = [0, 1];
    for (const [u, v] of edges) {
      for (const w of [u, v]) {
        const cr = dx * (w[1] - p[1]) - dy * (w[0] - p[0]);
        if (Math.abs(cr) < EPS) {
          const t = ((w[0] - p[0]) * dx + (w[1] - p[1]) * dy) / L2;
          if (t > EPS && t < 1 - EPS) ts.push(t);
        }
      }
      const ex = v[0] - u[0];
      const ey = v[1] - u[1];
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < EPS) continue;
      const t = ((u[0] - p[0]) * ey - (u[1] - p[1]) * ex) / den;
      const w2 = ((u[0] - p[0]) * dy - (u[1] - p[1]) * dx) / den;
      if (t > EPS && t < 1 - EPS && w2 > -EPS && w2 < 1 + EPS) ts.push(t);
    }
    ts.sort((x, y) => x - y);
    let di = -1;
    let flip = false;
    for (let i = 0; i < DIRS.length; i++) {
      const d = DIRS[i];
      if (Math.abs(dx * d[1] - dy * d[0]) < EPS) {
        di = i;
        flip = dx * d[0] + dy * d[1] < 0;
      }
    }
    const L = Math.sqrt(L2);
    const nx = (-dy / L) * 0.01;
    const ny = (dx / L) * 0.01;
    for (let i = 0; i + 1 < ts.length; i++) {
      if (ts[i + 1] - ts[i] < 1e-6) continue;
      const tm = (ts[i] + ts[i + 1]) / 2;
      const ma = p[0] + dx * tm;
      const mb = p[1] + dy * tm;
      if (idAt(ma + nx, mb + ny) === idAt(ma - nx, mb - ny)) continue;
      if (di < 0) return null;
      const d = DIRS[di];
      const dd = d[0] * d[0] + d[1] * d[1];
      const A: Pt = [p[0] + dx * ts[i], p[1] + dy * ts[i]];
      const B: Pt = [p[0] + dx * ts[i + 1], p[1] + dy * ts[i + 1]];
      let u1 = (A[0] * d[0] + A[1] * d[1]) / dd;
      let u2 = (B[0] * d[0] + B[1] * d[1]) / dd;
      if (flip) [u1, u2] = [u2, u1];
      const lk = di + ":" + Math.round((A[0] * d[1] - A[1] * d[0]) * 1000);
      let ln = lines.get(lk);
      if (!ln) lines.set(lk, (ln = { di, base: flip ? B : A, ub: u1, iv: [] }));
      ln.iv.push([u1, u2]);
    }
  }

  const segs = new Set<string>();
  for (const ln of lines.values()) {
    ln.iv.sort((x, y) => x[0] - y[0]);
    const merged: Pt[] = [];
    for (const iv of ln.iv) {
      const l = merged[merged.length - 1];
      if (l && iv[0] <= l[1] + 1e-6) l[1] = Math.max(l[1], iv[1]);
      else merged.push([iv[0], iv[1]]);
    }
    const d = DIRS[ln.di];
    for (const [u1, u2] of merged) {
      const a = ln.base[0] + (u1 - ln.ub) * d[0];
      const b = ln.base[1] + (u1 - ln.ub) * d[1];
      const n = u2 - u1;
      const off = (v: number) => Math.abs(v - Math.round(v)) > 1e-4;
      if (off(a) || off(b) || off(n)) return null;
      for (let i = 0; i < Math.round(n); i++)
        segs.add(Math.round(a) + i * d[0] + "," + (Math.round(b) + i * d[1]) + "," + ln.di);
    }
  }
  return { segs, faces: F.slice().sort((x, y) => x.d - y.d) };
}
