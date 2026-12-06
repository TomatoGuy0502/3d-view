<script setup lang="ts">
import { computed } from "vue";
import { FLOOR, MAX_HEIGHT, useBuild } from "../composables/useBuild";
import { useGame } from "../composables/useGame";
import { C, toScreen } from "../game/board";
import { buildFaces } from "../game/iso";
import ThreeViews from "./ThreeViews.vue";

/** Isometric floor: click a tile or any face of a stack to add (or remove) a cube on it */
const { tool } = useGame();
const { model, built, matches, solved, dropped, tap } = useBuild();

const PAD = 0.3;
// lattice point of (x,y,z) is (x−z, y+z): the floor spans 0..2·FLOOR·C, stacks rise MAX_HEIGHT
const TOP = -FLOOR / 2 - MAX_HEIGHT;
const VIEW_BOX = `${-PAD} ${TOP - PAD} ${2 * FLOOR * C + PAD * 2} ${FLOOR / 2 - TOP + PAD * 2 + 0.4}`;
const poly = (pts: [number, number][]) => pts.map((p) => toScreen(...p).join(",")).join(" ");

const tiles: { x: number; y: number; points: string }[] = [];
for (let x = 0; x < FLOOR; x++)
  for (let y = 0; y < FLOOR; y++)
    tiles.push({
      x,
      y,
      points: poly([
        [x, y],
        [x + 1, y],
        [x + 1, y + 1],
        [x, y + 1],
      ]),
    });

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
const VIEW_LABELS = ["上", "前", "右"];
</script>

<template>
  <svg
    :viewBox="VIEW_BOX"
    class="canvas"
    :class="{ erase: tool === 'erase', locked: solved }"
    role="application"
    aria-label="積木地板"
    @contextmenu.prevent
  >
    <polygon
      v-for="t in tiles"
      :key="`${t.x},${t.y}`"
      class="tile"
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
    <text :x="FLOOR * C * 0.5 - 0.35" :y="FLOOR / 4 + 0.55">前</text>
    <text :x="FLOOR * C * 1.5 + 0.35" :y="FLOOR / 4 + 0.55">右</text>
  </svg>
  <div class="mine">
    <h2>
      你堆出來的三視圖
      <template v-if="built">
        <span v-for="(ok, i) in matches" :key="i" :class="ok ? 'good' : 'bad'">
          {{ VIEW_LABELS[i] }}{{ ok ? "✓" : "✗" }}
        </span>
      </template>
    </h2>
    <ThreeViews v-if="built" :model="built" row />
    <div v-else class="canvas empty">還沒放積木</div>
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
.tile:hover {
  fill: var(--dot);
}
.erase .tile,
.erase .face {
  cursor: cell;
}
.locked .tile,
.locked .face {
  cursor: default;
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
