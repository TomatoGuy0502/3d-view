import type { Pt } from "../game/types";

/** pointer position in the SVG's own (viewBox) coordinates */
export function svgPoint(svg: SVGSVGElement, ev: PointerEvent): Pt {
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  return [p.x, p.y];
}
