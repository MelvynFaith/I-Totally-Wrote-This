import type { Grade } from "../../shared/types.js";
import { OUTCOMES, outcome, type OutcomeId } from "./outcome.js";
import type { Turn } from "./reducer.js";
import { grade, tally } from "./result.js";

export interface Records {
  best: { grade: Grade; points: number } | null;
  /** Special endings seen so far. */
  endings: OutcomeId[];
}

export const noRecords: Records = { best: null, endings: [] };

/** Adding the same run twice changes nothing. */
export function addRun(records: Records, turns: Turn[]): Records {
  const letter = grade(turns);
  if (letter === null) return records;
  const { points } = tally(turns);
  const ending = outcome(turns);
  return {
    best: !records.best || points > records.best.points ? { grade: letter, points } : records.best,
    endings: ending && !records.endings.includes(ending) ? [...records.endings, ending] : records.endings,
  };
}

/** Saved text can be missing, damaged or from another version. */
export function parseRecords(text: string | null): Records {
  try {
    const raw = JSON.parse(text ?? "");
    const best = /^[A-E]$/.test(raw.best?.grade) && Number.isFinite(raw.best.points) ? raw.best : null;
    const endings = (raw.endings as unknown[]).filter((id): id is OutcomeId => Object.hasOwn(OUTCOMES, id as string));
    return { best, endings: [...new Set(endings)] };
  } catch {
    return noRecords;
  }
}
