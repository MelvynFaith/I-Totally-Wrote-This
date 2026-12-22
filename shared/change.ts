import type { Card } from "./types.js";

/** The card's lines after the overnight change. The card itself is never modified. */
export function changedCode(card: Card): string[] {
  const { change, code, start } = card;
  if (!change) return code;
  // A function replacement keeps "$" in `to` literal.
  return code.map((line, i) => (start + i === change.line ? line.replace(change.from, () => change.to) : line));
}
