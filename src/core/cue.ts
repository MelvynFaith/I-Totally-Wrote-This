import type { Sound } from "../sound.js";
import type { RunState } from "./reducer.js";
import { grade, tally } from "./result.js";

/** The sound for moving from one state to the next, or null. Plays only what the screen already shows. */
export function cue(before: RunState, now: RunState): Sound | null {
  const newRun = before.runId !== now.runId;
  // The lecturer appears with "You built this?" once the project is known.
  if (now.scene === "cold" && now.project && (newRun || !before.project)) return "knock";
  if (newRun) return null;
  if (!before.changed && now.changed) return "ping";
  if (before.scene === "night" && now.scene === "demo") return "knock";
  // The same chirp whether the summary is true or not.
  if (now.log.length > before.log.length) return now.log.at(-1)!.action === "read" ? "page" : "chirp";
  if (before.scene !== "result" && now.scene === "result") {
    const letter = grade(now.turns);
    return letter === "A" || letter === "B" || letter === "C" ? "pass" : "fail";
  }
  if ((before.step !== "reading" && now.step === "reading") || (before.step === "choices" && now.step === "gamble")) {
    return "submit";
  }
  if (before.step === "evidence" || now.step !== "evidence") return null;
  if (tally(now.turns).caught && !tally(before.turns).caught) return "caught";
  const finding = now.turns.at(-1)?.finding;
  if (finding === "right") return "right";
  return finding === "gap" || finding === "half" ? null : "wrong";
}

/** One tick as each of the last ten seconds begins, higher for the last three. */
export function tick(beforeMs: number, nowMs: number): Sound | null {
  const second = Math.ceil(nowMs / 1000);
  if (second === Math.ceil(beforeMs / 1000) || second < 1 || second > 10) return null;
  return second <= 3 ? "tickHigh" : "tick";
}
