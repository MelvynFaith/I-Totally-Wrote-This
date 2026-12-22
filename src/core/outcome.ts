import { grade, tally } from "./result.js";
import type { Turn } from "./reducer.js";

export type OutcomeId = "flawless" | "honest" | "caught" | "clown" | "yesterday";

export const OUTCOMES: Record<OutcomeId, { title: string; line: string }> = {
  flawless: { title: "You actually wrote this", line: "Three right answers and not one doubt. He has no further questions." },
  honest: { title: "The honest student", line: "You admitted all three. He writes down: teachable." },
  caught: { title: "Caught red-handed", line: "The LARP meter hit 100. Everyone in the room knows." },
  clown: { title: "The clown's best friend", line: "OpenClown lied, and you defended it with full confidence." },
  yesterday: { title: "Time traveller", line: "A perfect answer, about code that stopped existing at 3 AM." },
};

/** The special ending of a graded run, rarest first, or null for an ordinary one. */
export function outcome(turns: Turn[]): OutcomeId | null {
  if (grade(turns) === null) return null;
  const kept = turns.filter((t) => !t.disputed);
  if (kept.every((t) => t.finding === "right" && t.confidence === "sure")) return "flawless";
  if (kept.every((t) => t.finding === "gap")) return "honest";
  if (tally(turns).caught) return "caught";
  if (kept.some((t) => t.finding === "clown" && t.confidence === "sure")) return "clown";
  if (kept.some((t) => t.finding === "yesterday")) return "yesterday";
  return null;
}
