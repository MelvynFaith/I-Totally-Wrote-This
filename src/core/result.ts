import { DODGED, GAMBLE, GAP, GRADES, MAX_POINTS, METER_MAX, METER_START } from "../../shared/balance.js";
import type { Card, Grade, Project } from "../../shared/types.js";
import type { RunState, Turn } from "./reducer.js";

export function turnScore(turn: Turn): { points: number; meter: number } {
  if (turn.finding === "dodged") return DODGED;
  if (turn.finding === "gap") return GAP;
  return GAMBLE[turn.finding][turn.confidence!];
}

/** Recomputed from the turns every time, so a dispute needs no undo. */
export function tally(turns: Turn[]): { points: number; meter: number; caught: boolean } {
  let points = 0;
  let meter = METER_START;
  let caught = false;
  for (const turn of turns.filter((t) => !t.disputed)) {
    const score = turnScore(turn);
    points += score.points;
    meter = Math.min(METER_MAX, Math.max(0, meter + score.meter));
    caught ||= meter >= METER_MAX;
  }
  return { points, meter, caught };
}

/** null: too much in dispute to grade. */
export function grade(turns: Turn[]): Grade | null {
  if (turns.filter((t) => t.disputed).length > 1) return null;
  const share = tally(turns).points / MAX_POINTS;
  return GRADES.find(([, lowest]) => share >= lowest)?.[0] ?? "E";
}

export interface StudyItem {
  card: Card;
  /** null when the card was not asked. */
  turn: Turn | null;
}

/** What the player did not know, always described from the original code. */
export function studyList(state: RunState): StudyItem[] {
  return state.cards.flatMap<StudyItem>((card) => {
    const turn = state.turns.find((t) => t.cardId === card.id) ?? null;
    if (!turn) return [{ card, turn }];
    const known = turn.disputed || turn.finding === "right" || turn.finding === "yesterday";
    return known ? [] : [{ card, turn }];
  });
}

/** The worst bluff, or the best defence on a clean run. */
export function headline(turns: Turn[]): { kind: "bluff" | "defence"; turn: Turn } | null {
  const kept = turns.filter((t) => !t.disputed);
  const bluffs = kept
    .filter((t) => t.finding === "wrong" || t.finding === "clown" || t.finding === "dodged")
    .sort((a, b) => turnScore(b).meter - turnScore(a).meter);
  if (bluffs[0]) return { kind: "bluff", turn: bluffs[0] };
  const right = kept.filter((t) => t.finding === "right").sort((a, b) => turnScore(b).points - turnScore(a).points);
  return right[0] ? { kind: "defence", turn: right[0] } : null;
}

export function codeLink(project: Project, card: Card): string {
  const path = card.path.split("/").map(encodeURIComponent).join("/");
  return `https://github.com/${project.owner}/${project.name}/blob/${project.commit}/${path}#L${card.start}-L${card.end}`;
}

export function copyText(state: RunState): string {
  return studyList(state)
    .map(({ card }) => `- [ ] ${card.title}: ${card.question}\n      ${codeLink(state.project!, card)}`)
    .join("\n");
}
