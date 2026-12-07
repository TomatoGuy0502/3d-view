# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A browser puzzle game (Vue 3 + TypeScript, built with Vite+ `vp`): read three orthographic views and draw the solid on an isometric dot board, or the reverse, or stack cubes until the views match. No server: progress lives in `localStorage`, deployed to GitHub Pages. README (in Chinese) has the module table; `GLOSSARY.md` defines the domain words (play, difficulty, level, place, sheet, stroke, mark, progress). Use them.

## Commands

```bash
vp dev                                  # dev server (only one per project: reuse a running one, e.g. :5173)
vp check                                # format + lint + type-aware lint; `vp check --fix` formats
vp test run                             # all tests (test/)
vp test run test/progress.test.ts       # one file
vp test run -t "keeps the cube level"   # tests whose name matches
pnpm build                              # vue-tsc -b && vp build
./node_modules/.bin/vue-tsc -b          # type check alone (`npx vue-tsc` fails: devEngines pins pnpm)
```

- The pre-commit hook runs `vp staged`, which runs `vp check --fix` on staged files.
- CI (`.github/workflows/pages.yml`) runs the tests and the build on every push to `master`, then deploys to Pages.
- Lint enforces `vite-plus/prefer-vite-plus-imports`: import test helpers from `vite-plus/test`, not `vitest`.
- The lint rule `unbound-method` is on. Return arrow functions (not method shorthand) from modules whose functions callers pass around.

## Architecture

**`src/game/` is pure TypeScript** (no Vue, no DOM) and holds all puzzle logic:

- `generate.ts` makes each puzzle from `(play, mode, level)` alone, with a seeded PRNG. Changing it changes every saved level and every shared link (`#reverse-slope-12`), so tests pin that output. `PLAYS` order matters: a later play never repeats an earlier play's shape at the same level.
- `solver.ts` keeps only draw puzzles whose three views have a single answer. `iso.ts` turns a model into the isometric line drawing (the answer to draw play). `views.ts` / `viewDrawing.ts` do the same for the three views (the answer to reverse play).
- Coordinates: isometric lattice point `(a,b) = (x−z, y+z)`. A drawn piece is keyed `"a,b,dirIndex"` (`lattice.ts`), and a view piece `"view:x1,y1,x2,y2"`. The dot board (`board.ts`, `KX`/`MY`) is exactly as large as the largest solid (4×4 columns, 4 high).
- `progress.ts` is the only module that knows the save format (key `iso-puzzle-2`). Draw play keeps the legacy slot `"mode:level"`; the other plays use `"play@mode:level"`. Don't break old saves. It takes a `Store`, so tests give it a map.

**`src/composables/` holds game state as module-level singletons** (one game per page):

- `useGame.ts` holds play, difficulty, level, puzzle and the message. Importing it does nothing; `startGame(store, address)` in `src/main.ts` wires it to `localStorage` and the address bar. The address always names the puzzle on screen.
- The level is kept per difficulty and shared by all plays. Build play is cube only.
- Daily puzzles are a `Place` with a `day` (`"2026-12-07"`, local date via `game/day.ts`): `dailyPuzzle` seeds from the date, Progress keeps them under `daily@<day>:<play>` and counts the streak (`finishDay` only when solved on that day). `startGame` takes a clock for tests. `tutorial` (level 1 only, never daily) gates the tracing and the build guide.
- Each play has a **sheet** (the player's answer). `sheet.ts` is the shared core: undo, keeping the sheet, the solved check and its mark, the shown answer. It reloads itself by watching `puzzle`, so a load is visible only after the watcher flush (`await Promise.resolve()` in tests).
- `lineSheet.ts` builds the draw and reverse sheets on that core (`useDrawing`, `useReverse`); `useBuild.ts` builds the build sheet.
- `useCoop.ts` is playing together (draw play only), over PeerJS loaded on demand. It sees the partner only through a `Link`, so tests script one. Strokes go as diffs (`add`/`del`) against what the partner last knew, a new puzzle as `goto` with the whole sheet. Both players keep the room id in `?room=`, outside the hash. On load `enter(id)` holds that id as host if it is free, else joins whoever holds it, so either player can reload. A closed connection without a `bye` is a drop: the guest keeps knocking. A player is a tab (`me`, in `sessionStorage`). Two to a room: the host `admit`s the first tab and after that only it, and turns a third away with `full`. Only a tab that has been in the room may hold its id; a new one only knocks.
- `useStroke.ts` owns press, drag and release on the line boards. Each board supplies only a `Pen`: which dot is under the pointer, which piece is near it.
- `useSpin.ts` turns a solved solid; `lens().faces()` gives the faces to paint, far first.
- Marks: 1 = solved alone, 2 = finished with the answer shown. Solving alone replaces a helped mark, never the reverse. A sheet that is only loaded or brought back by undo keeps its mark.

**Text and messages:**

- Two languages, `src/locales/en.ts` and `zh-Hant.ts`, with the same keys.
- Messages are stored as functions (`say(() => t("…"))`) so they follow a language change.

**Offline:** `public/sw.js` serves network first and caches everything it fetches. `base: "./"`, so the build works under any path.

## Tests

- Tests live in `test/`. `game.test.ts` covers the pure game logic; `progress.test.ts` covers the save format.
- `game-state.test.ts` covers the composables. It calls `startGame` with an in-memory store and a fake address, with no DOM and no stubbed globals. Node warns that `localStorage` is unavailable: the language and vibration settings read it inside try blocks. That warning is harmless.
- Comments of the form `shortcut: <limit>, <when to upgrade>` mark known, accepted limits. Don't "fix" them unless the limit is reached.
