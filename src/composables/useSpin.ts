import { ref } from "vue";
import { camera, HOME, type SolidFace } from "../game/solid";
import type { Pt } from "../game/types";

const STEP = Math.PI / 12;
const MS = 250;

/**
 * Turning a finished solid by dragging or with the arrow keys. `spun` tells the board to swap
 * its flat picture for the 3D one; pressing twice or Home turns it back.
 * The board decides when turning is allowed and calls reset() when its solid changes.
 */
export function useSpin() {
  const spun = ref(false);
  const yaw = ref(HOME.yaw);
  const pitch = ref(HOME.pitch);
  /** how far the solid has moved from where it stood (0) to where it has room to turn (1) */
  const slide = ref(0);
  /** last pointer position while turning */
  let turning: { x: number; y: number } | null = null;
  let raf = 0;
  /** the last press, to tell a double one */
  let last = { t: 0, x: 0, y: 0 };

  /** slide out to the turning place, or (home) turn and slide back */
  function glide(home: boolean) {
    cancelAnimationFrame(raf);
    // come back the short way round
    const dy = yaw.value - HOME.yaw;
    const from = {
      yaw: HOME.yaw + Math.atan2(Math.sin(dy), Math.cos(dy)),
      pitch: pitch.value,
      slide: slide.value,
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = still ? 1 : Math.min(1, Math.max(0, now - t0) / MS);
      const e = k * (2 - k);
      if (home) {
        yaw.value = from.yaw + (HOME.yaw - from.yaw) * e;
        pitch.value = from.pitch + (HOME.pitch - from.pitch) * e;
        slide.value = from.slide * (1 - e);
      } else slide.value = from.slide + (1 - from.slide) * e;
      if (k < 1) raf = requestAnimationFrame(step);
      else if (home) spun.value = false;
    };
    step(t0);
  }
  function turn(dYaw: number, dPitch: number) {
    if (!spun.value || slide.value < 1) glide(false);
    spun.value = true;
    yaw.value += dYaw;
    pitch.value = Math.min(Math.PI / 2, Math.max(0, pitch.value + dPitch));
  }
  const goHome = () => spun.value && glide(true);

  return {
    spun,
    slide,
    /** back to the flat picture at once */
    reset() {
      cancelAnimationFrame(raf);
      spun.value = false;
      yaw.value = HOME.yaw;
      pitch.value = HOME.pitch;
      slide.value = 0;
    },
    /** pointer down */
    grab(ev: PointerEvent) {
      // a second press soon after and close by turns it back. Counted here, not left to dblclick,
      // which touch screens do not send for a board that takes its own touches
      const again =
        ev.timeStamp - last.t < 350 && Math.hypot(ev.clientX - last.x, ev.clientY - last.y) < 30;
      last = again ? { t: 0, x: 0, y: 0 } : { t: ev.timeStamp, x: ev.clientX, y: ev.clientY };
      if (again) return void goHome();
      turning = { x: ev.clientX, y: ev.clientY };
    },
    /** pointer move; false when no turn is going on */
    drag(ev: PointerEvent) {
      if (!turning) return false;
      // nothing happens until the pointer really moves, so a tap does not turn it
      const [dx, dy] = [ev.clientX - turning.x, ev.clientY - turning.y];
      if (dx || dy) turn(-dx * 0.01, dy * 0.01);
      turning = { x: ev.clientX, y: ev.clientY };
      return true;
    },
    release() {
      turning = null;
    },
    key(ev: KeyboardEvent) {
      const d = {
        ArrowLeft: [STEP, 0],
        ArrowRight: [-STEP, 0],
        ArrowUp: [0, -STEP],
        ArrowDown: [0, STEP],
      }[ev.key];
      if (d) turn(d[0], d[1]);
      else if (ev.key === "Home") goHome();
      else return;
      ev.preventDefault();
    },
    /** the current view: the solid turns about `c`, which slides from sheet position `from` to `to` */
    lens(c: number[], from: Pt, to: Pt) {
      const cam = camera(yaw.value, pitch.value);
      const at = from.map((v, i) => v + (to[i] - v) * slide.value);
      /** larger is nearer the viewer */
      const depth = (p: number[]) =>
        p[0] * cam.toward[0] + p[1] * cam.toward[1] + p[2] * cam.toward[2];
      const xy = (p: number[]) =>
        cam.flat([p[0] - c[0], p[1] - c[1], p[2] - c[2]]).map((v, i) => v + at[i]) as Pt;
      const svg = (p: number[]) => xy(p).join(" ");
      return {
        xy,
        /** the faces turned toward the viewer, far ones first: polygon points and crease path */
        faces: (solid: SolidFace[]) =>
          solid
            .filter((f) => depth(f.n) > 1e-6)
            .sort((p, q) => depth(p.cell) - depth(q.cell))
            .map((f) => ({
              type: f.type,
              points: f.pts.map(svg).join(" "),
              lines: f.lines.map(([p, q]) => `M${svg(p)}L${svg(q)}`).join(""),
            })),
      };
    },
  };
}
