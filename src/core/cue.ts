import type { Sound } from "../sound.js";
import type { RunState } from "./reducer.js";
import { tally } from "./result.js";

/** The sound for moving from one state to the next, or null. Plays only what the screen already shows. */
export function cue(before: RunState, now: RunState): Sound | null {
  if (before.runId !== now.runId) return null;
  if (!before.changed && now.changed) return "ping";
  if (before.scene !== "result" && now.scene === "result") return "grade";
  if (before.step === "evidence" || now.step !== "evidence") return null;
  if (tally(now.turns).caught && !tally(before.turns).caught) return "caught";
  const finding = now.turns.at(-1)?.finding;
  if (finding === "right") return "right";
  return finding === "gap" || finding === "half" ? null : "wrong";
}
