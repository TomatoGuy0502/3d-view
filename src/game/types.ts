/** '' = no wedge, 'R' = slopes down to the right, 'F' = slopes down to the front */
export type Slope = "" | "R" | "F";
export type Mode = "cube" | "slope";
/** draw: views → isometric drawing; reverse: solid → three views; build: views → stacked cubes */
export type Play = "draw" | "reverse" | "build";

/** Column (x,y) has h cubes plus an optional wedge on top. x: left→right, y: front→back. */
export interface Model {
  W: number;
  D: number;
  h: number[][];
  s: Slope[][];
}

export type Pt = [number, number];

/** Surface ids seen at the 4 sample points of one view cell (bottom, right, top, left); null = empty */
export type Cell = (string | null)[];
export type Grid = Cell[][];

export interface Views {
  top: Grid;
  front: Grid;
  side: Grid;
  W: number;
  D: number;
  H: number;
}

export type FaceType = "top" | "front" | "right" | "slopeF" | "slopeR";

export interface Face {
  pts: Pt[];
  id: string;
  type: FaceType;
  /** the column this face belongs to */
  col: Pt;
  /** paint order */
  d: number;
  /** depth plane: depth = A·a + B·b + K */
  A: number;
  B: number;
  K: number;
  sgn: number;
}

/** Unit segments are keyed "a,b,dirIndex" on the isometric lattice */
export interface IsoSolution {
  segs: Set<string>;
  faces: Face[];
}
