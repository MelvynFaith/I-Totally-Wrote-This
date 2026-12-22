import type { Confidence, Finding, Grade } from "./types.js";

export const NIGHT_MINUTES = 240; // 1 AM to 5 AM
export const CHANGE_AT = 120; // 3 AM
export const READ_COST = 60;
export const ASK_COST = 15;

export const METER_START = 30;
export const METER_MAX = 100;
export const MAX_POINTS = 90;

type Score = { points: number; meter: number };

export const GAMBLE: Record<Exclude<Finding, "dodged" | "gap">, Record<Confidence, Score>> = {
  right: { sure: { points: 30, meter: -15 }, think: { points: 20, meter: -5 } },
  half: { sure: { points: 15, meter: 0 }, think: { points: 10, meter: 0 } },
  yesterday: { sure: { points: 15, meter: 10 }, think: { points: 10, meter: 0 } },
  clown: { sure: { points: -10, meter: 25 }, think: { points: 0, meter: 5 } },
  wrong: { sure: { points: -15, meter: 35 }, think: { points: 0, meter: 10 } },
};
export const DODGED: Score = { points: 0, meter: 15 };
export const GAP: Score = { points: 5, meter: 0 };

/** Lowest share of MAX_POINTS for each grade; anything lower is E. */
export const GRADES: [Grade, number][] = [
  ["A", 0.85],
  ["B", 0.55],
  ["C", 0.35],
  ["D", 0.15],
];
