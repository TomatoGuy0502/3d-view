<script setup lang="ts">
import { useTemplateRef, watch } from "vue";
import { cheers } from "../composables/useGame";

/** Paper pieces shot in from both sides of the screen when the player solves a puzzle */
const canvas = useTemplateRef("canvas");
const COLORS = ["#e4694f", "#f2b33d", "#6fb35c", "#4a9bd1", "#b57be0", "#f6efe2"];
const PER_SIDE = 70;
interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  turn: number;
  spin: number;
  color: string;
}
let pieces: Piece[] = [];
let raf = 0;
let last = 0;

watch(cheers, () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = canvas.value!;
  const W = (c.width = innerWidth);
  const H = (c.height = innerHeight);
  for (const side of [1, -1])
    for (let i = 0; i < PER_SIDE; i++) {
      // up and towards the middle; speeds are in screen heights so it looks alike on any size
      const angle = ((45 + Math.random() * 40) * Math.PI) / 180;
      const speed = H * (0.8 + Math.random() * 1.3);
      pieces.push({
        x: side > 0 ? 0 : W,
        y: H * 0.7,
        vx: side * Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        turn: Math.random() * 6,
        spin: (Math.random() - 0.5) * 16,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    }
  cancelAnimationFrame(raf);
  last = performance.now();
  raf = requestAnimationFrame(frame);
});

function frame(now: number) {
  const c = canvas.value;
  if (!c) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  pieces = pieces.filter((p) => p.y < c.height + 20);
  for (const p of pieces) {
    // gravity against air drag: paper shoots out fast, then flutters down
    p.vy += c.height * 1.2 * dt;
    p.vx *= 1 - 1.2 * dt;
    p.vy *= 1 - 1.2 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.turn += p.spin * dt;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.turn);
    g.scale(1, Math.cos(p.turn * 1.7));
    g.fillStyle = p.color;
    g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    g.restore();
  }
  if (pieces.length) raf = requestAnimationFrame(frame);
}
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" />
</template>

<style scoped>
canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
}
</style>
