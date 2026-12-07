# Glossary

Words the code and its reviews use for the game. Code names in brackets.

- **Play** (`Play`): how a puzzle is answered: draw (views → isometric drawing), reverse (solid → three views), build (views → stacked cubes).
- **Difficulty** (`Mode`): cube, or slope (cubes and wedges). Build play is cubes only.
- **Level**: a puzzle's number within a play and difficulty; the puzzle is generated from it alone.
- **Place** (`Place`): one puzzle: a play, a difficulty and a level.
- **Sheet**: the player's answer to the puzzle on screen: drawn line pieces, or stacked heights in build play.
- **Stroke** (`useStroke`): one press, drag and release on a line board. It draws a line to each dot the pointer reaches (or erases what it passes over) and is one undo step.
- **Mark** (`Solved`): how a puzzle was solved: 1 alone, 2 with the answer shown ("helped"). Solving alone replaces a helped mark, never the reverse.
- **Daily puzzle** (`day`): one of a day's three puzzles, one per play, cubes of a middle size, the same for everyone on that date (the player's own midnight starts a new day). Kept apart from the levels.
- **Streak**: days in a row whose three daily puzzles were all finished on that very day; today counts once done.
- **Progress** (`src/game/progress.ts`): what the player has done: the last place, a level per difficulty, the marks and the unfinished sheets. The only module that knows the save format.
