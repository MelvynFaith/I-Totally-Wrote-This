import { MAX_POINTS } from "../../shared/balance.js";
import type { Turn } from "./reducer.js";
import { grade, tally } from "./result.js";

/** The lecturer's joke: how much of the project the player "wrote", from the points. null for an ungraded run. */
export function wroteShare(turns: Turn[]): number | null {
  if (grade(turns) === null) return null;
  return shareOf(tally(turns).points);
}

export const shareOf = (points: number) => Math.round((Math.max(0, points) / MAX_POINTS) * 100);

export const splitLine = (share: number) => `You ${share}% · OpenClown ${100 - share}%`;
