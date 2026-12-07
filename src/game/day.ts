/* Days are written "2026-12-07": they sort as text, and a link can carry them. */

const pad = (n: number) => String(n).padStart(2, "0");

/** the player's own date at a moment: a new day starts at their midnight */
export const dayOf = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** whole days since 1970-01-01 (counted in UTC, so no daylight saving gets in the way) */
export const dayNumber = (day: string): number => Date.parse(day + "T00:00:00Z") / 86_400_000;

/** whether `day` is a real date such as "2026-12-07" (not "2026-02-30") */
export const isDay = (day: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isInteger(dayNumber(day)) &&
  new Date(dayNumber(day) * 86_400_000).toISOString().startsWith(day);

export const prevDay = (day: string): string =>
  new Date((dayNumber(day) - 1) * 86_400_000).toISOString().slice(0, 10);
