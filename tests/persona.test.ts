import { expect, test } from "vitest";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../shared/sample.js";
import type { Persona, Reading } from "../shared/types.js";
import { choices, currentCard } from "../src/core/demo.js";
import { initialState, reducer, type Event, type RunState } from "../src/core/reducer.js";
import { grade, tally } from "../src/core/result.js";

const run = (state: RunState, ...events: Event[]) => events.reduce(reducer, state);

/** One question by the judge, one by choices and one "I don't know". */
function play(persona: Persona): RunState {
  let state = run(
    initialState,
    { type: "LOAD_SAMPLE", runId: 1, seed: 7, persona, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS },
    { type: "COLD_ANSWER", text: "yes" },
    { type: "START_NIGHT" },
    { type: "GO_TO_DEMO" },
    { type: "GO_TO_DEMO" },
    { type: "SUBMIT", text: "x" },
  );
  const reading: Reading = { claim: "c", match: "other", playerQuote: "x", codeLine: currentCard(state).start, reply: "", press: null };
  state = run(state, { type: "READING_ARRIVED", runId: 1, seq: state.seq, reading }, { type: "SURE" }, { type: "NEXT" });
  state = run(state, { type: "SUBMIT", text: "x" });
  state = run(state, { type: "READING_FAILED", runId: 1, seq: state.seq });
  state = run(state, { type: "CHOOSE", choice: choices(state)[0]! }, { type: "THINK_SO" }, { type: "NEXT" });
  return run(state, { type: "DONT_KNOW" }, { type: "NEXT" });
}

test("the lecturer changes the words, never the cards, findings or score", () => {
  const runs = (["dry", "parent", "bro"] as const).map(play);
  const facts = (s: RunState) => ({
    cards: s.cards.map((c) => c.id),
    wrongCard: s.wrongCard,
    order: s.order,
    turns: s.turns.map(({ reply: _reply, ...turn }) => turn),
    score: tally(s.turns),
    grade: grade(s.turns),
  });
  expect(runs[0]!.scene).toBe("result");
  expect(facts(runs[1]!)).toEqual(facts(runs[0]!));
  expect(facts(runs[2]!)).toEqual(facts(runs[0]!));
  expect(new Set(runs.map((s) => s.turns[0]!.reply)).size).toBe(3);
});
