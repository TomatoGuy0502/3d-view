<script setup lang="ts">
import { computed } from "vue";
import { FLOOR, MAX_HEIGHT, useBuild } from "../composables/useBuild";
import { useGame } from "../composables/useGame";
import { C, toScreen } from "../game/board";
import { buildFaces } from "../game/iso";
import ThreeViews from "./ThreeViews.vue";

/** Isometric floor: click a tile or any face of a stack to add (or remove) a cube on it */
const { tool } = useGame();
const { model, built, matches, tap } = useBuild();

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
    .map((f) => ({ type: f.type, x: f.col[0], y: f.col[1], points: poly(f.pts) })),
);
const VIEW_LABELS = ["上", "前", "右"];
</script>

<template>
  <svg
    :viewBox="VIEW_BOX"
    :class="{ erase: tool === 'erase' }"
    role="application"
    aria-label="積木地板"
  >
    <polygon
      v-for="t in tiles"
      :key="`${t.x},${t.y}`"
      class="tile"
      :points="t.points"
      @click="tap(t.x, t.y)"
    />
    <polygon
      v-for="(f, i) in faces"
      :key="i"
      class="face"
      :points="f.points"
      :fill="`var(--${f.type})`"
      @click="tap(f.x, f.y)"
    />
    <text :x="FLOOR * C * 0.5 - 0.35" :y="FLOOR / 4 + 0.55">前</text>
    <text :x="FLOOR * C * 1.5 + 0.35" :y="FLOOR / 4 + 0.55">右</text>
  </svg>
  <div v-if="built" class="mine">
    <h2>
      你堆出來的三視圖
      <span v-for="(ok, i) in matches" :key="i" :class="ok ? 'good' : 'bad'">
        {{ VIEW_LABELS[i] }}{{ ok ? "✓" : "✗" }}
      </span>
    </h2>
    <ThreeViews :model="built" class="preview" />
  </div>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 460px;
  user-select: none;
  -webkit-user-select: none;
}
.tile {
  fill: var(--fill);
  stroke: var(--sheet);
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
text {
  font-family: var(--font-body);
  font-size: 0.34px;
  fill: var(--muted);
  text-anchor: middle;
}
.mine {
  margin-top: 10px;
  border-top: 1px solid var(--rule);
  padding-top: 10px;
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
.preview {
  max-height: 170px;
}
</style>
