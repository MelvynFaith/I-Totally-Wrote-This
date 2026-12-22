import type { RunState, Turn } from "./reducer.js";
import { tally } from "./result.js";

const isBluff = (turn: Turn | undefined) => !!turn && ["wrong", "clown", "dodged"].includes(turn.finding);

/** What the lecturer adds after his reply, from how the player prepared and played. Never affects the score. */
export function remark(state: RunState): string | null {
  const turn = state.turns.at(-1);
  if (!turn || turn.disputed) return null;
  const { finding, confidence, cardId } = turn;
  const earlier = state.turns.slice(0, -1).filter((t) => !t.disputed);
  const seen = state.log.filter((e) => e.cardId === cardId);
  const read = seen.some((e) => e.action === "read");
  const asked = seen.some((e) => e.action === "ask");

  if (tally(state.turns).caught && !tally(earlier).caught) return "That is enough. You did not write this.";
  if (isBluff(turn)) {
    if (state.index === state.order.length - 1 && state.coldAnswer) return `And you told me: “${state.coldAnswer}”`;
    if (isBluff(earlier.at(-1))) return "That is two in a row.";
    if (asked && !read) return "You sound like someone who asked instead of reading.";
    if (confidence === "sure") return "What worries me is how sure you were.";
    return read ? "You have seen this code. Seeing is not reading." : null;
  }
  if (finding === "yesterday") return read ? "You did read it. Just not recently." : null;
  if (finding === "gap") return read ? null : "Next time, open the file first.";
  if (finding === "right") {
    if (isBluff(earlier.at(-1))) return "Better. Where was this a minute ago?";
    if (!read && !asked) return "And you did not even look at it last night. So you do know it.";
    if (confidence === "think") return "You can say that with more confidence.";
    return read ? "Somebody did their reading." : null;
  }
  return null;
}
