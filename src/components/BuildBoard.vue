<script setup lang="ts">
import { Check, X } from "@lucide/vue";
import { computed, useTemplateRef, watch } from "vue";
import { FLOOR, MAX_HEIGHT, useBuild } from "../composables/useBuild";
import { useGame } from "../composables/useGame";
import { useSpin } from "../composables/useSpin";
import { C, toScreen } from "../game/board";
import { buildFaces } from "../game/iso";
import { solidFaces } from "../game/solid";
import type { Pt } from "../game/types";
import { t } from "../i18n";
import ThreeViews from "./ThreeViews.vue";

/** Isometric floor: click a tile or any face of a stack to add (or remove) a cube on it */
const { tool, puzzle } = useGame();
const { model, built, matches, solved, dropped, guide, tap } = useBuild();

const PAD = 0.3;
// lattice point of (x,y,z) is (x−z, y+z): the floor spans 0..2·FLOOR·C, stacks rise MAX_HEIGHT
const TOP = -FLOOR / 2 - MAX_HEIGHT;
const VIEW_BOX = `${-PAD} ${TOP - PAD} ${2 * FLOOR * C + PAD * 2} ${FLOOR / 2 - TOP + PAD * 2 + 0.4}`;
const poly = (pts: [number, number][]) => pts.map((p) => toScreen(...p).join(",")).join(" ");

const tiles: { x: number; y: number; corners: Pt[]; points: string }[] = [];
for (let x = 0; x < FLOOR; x++)
  for (let y = 0; y < FLOOR; y++) {
    const corners: Pt[] = [
      [x, y],
      [x + 1, y],
      [x + 1, y + 1],
      [x, y + 1],
    ];
    tiles.push({ x, y, corners, points: poly(corners) });
  }
// where the floor's two labels stand, as points on the floor
const LABELS: [string, number, number][] = [
  ["front", 2.35, -0.75],
  ["right", FLOOR + 0.75, FLOOR - 2.35],
];

const faces = computed(() =>
  buildFaces(model.value)
    .sort((p, q) => p.d - q.d)
    .map((f) => {
      const [x, y] = f.col;
      const z = f.d - x + y;
      const d = dropped.value;
      return {
        // keyed by cube, so a face only (re)plays the drop when its cube is put down
        key: `${x},${y},${z},${f.type}`,
        type: f.type,
        x,
        y,
        drop: !!d && d.x === x && d.y === y && d.z === z,
        points: poly(f.pts),
      };
    }),
);
/** level 1: the tiles to stack on, and how many more each needs (written on top of its stack) */
const wanted = computed(() =>
  guide.value.map((g) => {
    const h = model.value.h[g.x][g.y];
    const [tx, ty] = toScreen(g.x + 0.5 - h, g.y + 0.5 + h);
    return { ...g, tx, ty };
  }),
);
const want = (x: number, y: number) => guide.value.some((g) => g.x === x && g.y === y);

// Once solved, dragging turns the floor and what stands on it about the middle of the board
const svg = useTemplateRef("svg");
const { spun, reset, grab, drag, release, key, lens } = useSpin();
watch([solved, puzzle], reset);
// the flat floor is drawn afresh after a turn: the last cube must not fall onto it a second time
watch(spun, () => (dropped.value = null));
function down(ev: PointerEvent) {
  if (!solved.value) return;
  svg.value!.setPointerCapture(ev.pointerId);
  grab(ev);
}
const turned = computed(() => {
  if (!spun.value) return null;
  const m = model.value;
  const c = [FLOOR / 2, FLOOR / 2, Math.max(...m.h.flat()) / 2];
  const { depth, xy } = lens(c, toScreen(c[0] - c[2], c[1] + c[2]), [
    FLOOR * C,
    (TOP + FLOOR / 2 + 0.4) / 2,
  ]);
  const at = (p: number[]) => xy(p).join(",");
  return {
    tiles: tiles.map((t) => t.corners.map(([x, y]) => at([x, y, 0])).join(" ")),
    faces: solidFaces(m)
      .filter((f) => depth(f.n) > 1e-6)
      .sort((p, q) => depth(p.cell) - depth(q.cell))
      .map((f) => ({ type: f.type, points: f.pts.map(at).join(" ") })),
    labels: LABELS.map(([s, x, y]) => ({ s, at: xy([x, y, 0]) })),
  };
});
const VIEW_LABELS = ["top", "front", "right"];
</script>

<template>
  <svg
    ref="svg"
    :viewBox="VIEW_BOX"
    class="canvas"
    :class="{ erase: tool === 'erase', locked: solved }"
    role="application"
    :aria-label="t(solved ? 'aria.buildSpin' : 'aria.floor')"
    :tabindex="solved ? 0 : -1"
    @pointerdown="down"
    @pointermove="drag"
    @pointerup="release"
    @pointercancel="release"
    @keydown="solved && key($event)"
    @contextmenu.prevent
  >
    <template v-if="turned">
      <polygon v-for="(points, i) in turned.tiles" :key="i" class="tile" :points="points" />
      <polygon
        v-for="(f, i) in turned.faces"
        :key="i"
        class="face"
        :points="f.points"
        :fill="`var(--${f.type})`"
      />
      <text v-for="l in turned.labels" :key="l.s" :x="l.at[0]" :y="l.at[1]">
        {{ t(`face.${l.s}`) }}
      </text>
    </template>
    <template v-else>
      <polygon
        v-for="t in tiles"
        :key="`${t.x},${t.y}`"
        class="tile"
        :class="{ want: want(t.x, t.y) }"
        :points="t.points"
        @click="tap(t.x, t.y)"
        @contextmenu="tap(t.x, t.y, true)"
      />
      <polygon
        v-for="f in faces"
        :key="f.key"
        class="face"
        :class="{ drop: f.drop }"
        :points="f.points"
        :fill="`var(--${f.type})`"
        @click="tap(f.x, f.y)"
        @contextmenu="tap(f.x, f.y, true)"
      />
      <text v-for="[s, x, y] in LABELS" :key="s" :x="toScreen(x, y)[0]" :y="toScreen(x, y)[1]">
        {{ t(`face.${s}`) }}
      </text>
      <text
        v-for="g in wanted"
        :key="`${g.x},${g.y}`"
        class="need"
        :class="{ over: g.need < 0 }"
        :x="g.tx"
        :y="g.ty"
      >
        {{ g.need }}
      </text>
    </template>
  </svg>
  <div class="mine">
    <h2>
      {{ t("panel.mine") }}
      <template v-if="built">
        <span v-for="(ok, i) in matches" :key="i" :class="ok ? 'good' : 'bad'">
          {{ t(`face.${VIEW_LABELS[i]}`) }}<component :is="ok ? Check : X" :size="13" />
        </span>
      </template>
    </h2>
    <ThreeViews v-if="built" :model="built" row />
    <div v-else class="canvas empty">{{ t("panel.empty") }}</div>
  </div>
</template>

<style scoped>
svg {
  user-select: none;
  -webkit-user-select: none;
}
.tile {
  fill: var(--fill);
  stroke: var(--canvas);
  stroke-width: 0.05;
  cursor: pointer;
}
.face {
  stroke: var(--ink);
  stroke-width: 0.045;
  stroke-linejoin: round;
  cursor: pointer;
}
.tile.want {
  fill: var(--accent-soft);
}
.tile:hover {
  fill: var(--dot);
}
.need {
  font-family: var(--font-mono);
  font-size: 0.5px;
  font-weight: 500;
  fill: var(--accent);
  dominant-baseline: central;
  pointer-events: none;
}
.need.over {
  fill: var(--bad);
}
.erase .tile,
.erase .face {
  cursor: cell;
}
svg.locked {
  touch-action: none;
}
.locked .tile,
.locked .face {
  cursor: grab;
}
.locked .tile:hover {
  fill: var(--fill);
}
/* in SVG, CSS px are user units: the cube falls 1.5 cubes and settles with a small bounce */
.drop {
  animation: drop 0.32s cubic-bezier(0.5, 0, 0.9, 0.6);
}
@keyframes drop {
  from {
    transform: translateY(-1.5px);
    opacity: 0;
  }
  35% {
    opacity: 1;
  }
  70% {
    transform: translateY(0);
  }
  85% {
    transform: translateY(-0.08px);
  }
  to {
    transform: translateY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .drop {
    animation: none;
  }
}
text {
  font-family: var(--font-body);
  font-size: 0.34px;
  fill: var(--muted);
  text-anchor: middle;
}
/* the floor gets twice the height of the preview strip */
svg {
  flex-grow: 2;
}
.mine {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin-top: 10px;
}
.empty {
  display: grid;
  place-items: center;
  color: var(--muted);
  font-size: 13px;
}
.mine span {
  margin-left: 8px;
}
.good {
  color: var(--good);
}
.bad {
  color: var(--bad);
}
</style>
