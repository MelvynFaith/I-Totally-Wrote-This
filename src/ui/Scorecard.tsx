import { MAX_POINTS, METER_MAX } from "../../shared/balance.js";
import { FINDING_NAMES } from "../../shared/lines.js";
import type { Finding } from "../../shared/types.js";
import type { RunState } from "../core/reducer.js";
import { grade, tally, turnScore } from "../core/result.js";
import { splitLine, wroteShare } from "../core/share.js";

const marks: Record<Finding, string> = {
  right: "🟩", half: "🟨", yesterday: "🕒", clown: "🤡", wrong: "🟥", dodged: "🟥", gap: "⬜",
};

// The first dispute replaces the card in the order. A second leaves an empty score.
export function rounds({ order, turns }: RunState) {
  return order.map(id => turns.find(turn => turn.cardId === id));
}

export function verdictText(state: RunState) {
  const { points, meter, caught } = tally(state.turns);
  const letter = grade(state.turns);
  const share = wroteShare(state.turns);
  const marksLine = rounds(state).map(t => !t || t.disputed ? "➖" : marks[t.finding]).join("");
  return [
    "I Totally Wrote This",
    marksLine + (letter ? `  Grade ${letter} · ${points}/${MAX_POINTS}` : "  Ungraded"),
    `LARP ${meter}/${METER_MAX}${caught ? " · CAUGHT" : ""}`,
    ...(share === null ? [] : [`Lecturer's verdict: you wrote ${share}% of this.`, splitLine(share)]),
  ].join("\n");
}

export function Scorecard({ state }: { state: RunState }) {
  return (
    <ol className="rounds" aria-label="Question scores">
      {rounds(state).map((turn, i) => {
        const active = state.scene === "demo" && state.index === i;
        const score = turn && !turn.disputed ? turnScore(turn) : null;
        const label = turn?.disputed ? "Disputed" : turn ? FINDING_NAMES[turn.finding] : "Pending";
        return (
          <li key={i} aria-current={active ? "step" : undefined} title={label}>
            Q{i + 1}
            {score ? (
              <b className={score.points > 0 ? "gain" : score.points < 0 ? "loss" : ""} aria-label={`${label}, ${score.points} points`}>
                {score.points > 0 ? "+" : ""}{score.points}
              </b>
            ) : <span>{turn?.disputed ? "×" : "—"}</span>}
          </li>
        );
      })}
    </ol>
  );
}
