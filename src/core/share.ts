import { MAX_POINTS } from "../../shared/balance.js";
import type { Turn } from "./reducer.js";
import { grade, tally } from "./result.js";

/** The lecturer's joke: how much of the project the player "wrote", from the points. null for an ungraded run. */
export function wroteShare(turns: Turn[]): number | null {
  if (grade(turns) === null) return null;
  return Math.round((Math.max(0, tally(turns).points) / MAX_POINTS) * 100);
}

export const splitLine = (share: number) => `You ${share}% · OpenClown ${100 - share}%`;
