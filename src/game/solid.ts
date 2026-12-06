import type { FaceType, Model, Pt } from "./types";

export type P3 = [number, number, number];

export interface SolidFace {
  pts: P3[];
  /** outward normal */
  n: P3;
  type: FaceType;
  /** the cell this face belongs to: paint order */
  cell: P3;
  /** its edges that are real creases, not seams between coplanar faces */
  lines: [P3, P3][];
}

type Kind = "" | "C" | "R" | "F";
const SQUARE: Pt[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
// side of a wedge in (horizontal, up): F rises to the back, R rises to the left
const SIDES: Record<string, Pt[]> = {
  full: SQUARE,
  F: [SQUARE[0], SQUARE[1], SQUARE[2]],
  R: [SQUARE[0], SQUARE[1], SQUARE[3]],
};
/** what a cell shows on its (dx,dy) side */
const side = (k: Kind, dx: number, dy: number): string =>
  k === "C"
    ? "full"
    : k === "R"
      ? dx
        ? dx < 0
          ? "full"
          : ""
        : "R"
      : k === "F"
        ? dy
          ? dy > 0
            ? "full"
            : ""
          : "F"
        : "";

/**
 * Every outside face of the solid, for looking at it from any side.
 * No bottom faces: the camera never goes below the floor.
 */
export function solidFaces(m: Model): SolidFace[] {
  const F: SolidFace[] = [];
  const kind = (x: number, y: number, z: number): Kind =>
    x < 0 || y < 0 || x >= m.W || y >= m.D || z < 0
      ? ""
      : z < m.h[x][y]
        ? "C"
        : z === m.h[x][y]
          ? m.s[x][y]
          : "";
  for (let x = 0; x < m.W; x++)
    for (let y = 0; y < m.D; y++)
      for (let z = 0; z <= m.h[x][y]; z++) {
        const k = kind(x, y, z);
        if (!k) continue;
        const add = (pts: P3[], n: P3, type: FaceType) =>
          F.push({ pts, n, type, cell: [x, y, z], lines: [] });
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const mine = side(k, dx, dy);
          const theirs = side(kind(x + dx, y + dy, z), -dx, -dy);
          if (!mine || theirs === "full" || theirs === mine) continue;
          add(
            SIDES[mine].map(([u, w]): P3 =>
              dx ? [x + (dx > 0 ? 1 : 0), y + u, z + w] : [x + u, y + (dy > 0 ? 1 : 0), z + w],
            ),
            [dx, dy, 0],
            dx ? "right" : "front",
          );
        }
        if (k === "C" && !kind(x, y, z + 1))
          add(
            SQUARE.map(([u, v]): P3 => [x + u, y + v, z + 1]),
            [0, 0, 1],
            "top",
          );
        if (k === "R")
          add(
            SQUARE.map(([u, v]): P3 => [x + u, y + v, z + 1 - u]),
            [1, 0, 1],
            "slopeR",
          );
        if (k === "F")
          add(
            SQUARE.map(([u, v]): P3 => [x + u, y + v, z + v]),
            [0, -1, 1],
            "slopeF",
          );
      }

  // an edge shared by two faces of the same plane is a seam, not a line
  const key = (f: SolidFace, i: number) => {
    const [p, q] = [f.pts[i].join(), f.pts[(i + 1) % f.pts.length].join()].sort();
    const [a, b, c] = f.n;
    const [px, py, pz] = f.pts[0];
    return `${f.n.join()}|${a * px + b * py + c * pz}|${p};${q}`;
  };
  const seen = new Map<string, number>();
  for (const f of F) f.pts.forEach((_, i) => seen.set(key(f, i), (seen.get(key(f, i)) ?? 0) + 1));
  for (const f of F)
    f.pts.forEach((p, i) => {
      if (seen.get(key(f, i)) === 1) f.lines.push([p, f.pts[(i + 1) % f.pts.length]]);
    });
  return F;
}

/** the board's own isometric view: from the front right, looking down */
export const HOME = { yaw: Math.PI / 4, pitch: Math.asin(1 / Math.sqrt(3)) };
// the dot board draws unit edges one unit long, which is a true isometric view enlarged by this
const S = Math.sqrt(1.5);

/** Orthographic camera circling the vertical axis; at HOME, flat(x,y,z) is toScreen(x−z, y+z) */
export function camera(yaw: number, pitch: number) {
  const [ca, sa, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return {
    /** unit vector towards the viewer */
    toward: [sa * cp, -ca * cp, sp] as P3,
    flat: ([x, y, z]: P3): Pt => [S * (x * ca + y * sa), S * (sp * (x * sa - y * ca) - cp * z)],
  };
}
