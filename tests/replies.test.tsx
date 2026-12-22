import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { excuseReply, GRADE_NOTES } from "../shared/lines.js";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../shared/sample.js";
import { initialState, reducer, type Event, type Turn } from "../src/core/reducer.js";
import { Result } from "../src/scenes/Result.js";

test.each([
  ["No.", "Refreshing. Sit down anyway."],
  ["nope", "Refreshing. Sit down anyway."],
  ["YES!", "We will see."],
  ["yep, last week", "We will see."],
  ["ChatGPT did", "And where is it now?"],
  ["me and AI", "And where is it now?"],
  ["yes, with Claude", "And where is it now?"],
  ["idk", "That is at least an answer."],
  ["I don't know", "That is at least an answer."],
  ["i don’t know", "That is at least an answer."],
  ["vibe-coded it", "I can feel that."],
  ["help", "That is what the night is for."],
  ["AI only helped a little.", "How little? I have all morning."],
])("%j is answered with %j", (answer, reply) => {
  expect(excuseReply(answer)).toBe(reply);
});

test.each(["not now, I know", "yesterday", "I said maybe", "helpful friends", "vibes", "precursor"])(
  "%j has none of the words on its own",
  (answer) => {
    expect(excuseReply(answer)).toBe("Good. Explain it.");
  },
);

test("the result shows the note for its grade", () => {
  const events: Event[] = [
    { type: "LOAD_SAMPLE", seed: 3, runId: 1, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS },
    { type: "COLD_ANSWER", text: "yes" },
    { type: "START_NIGHT" },
    { type: "GO_TO_DEMO" },
    { type: "GO_TO_DEMO" },
    ...Array.from({ length: 3 }, (): Event[] => [{ type: "DONT_KNOW" }, { type: "NEXT" }]).flat(),
  ];
  const done = events.reduce(reducer, initialState);
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
  const shown = (turns: Turn[]) => {
    const html = renderToStaticMarkup(<Result state={{ ...done, turns }} onAgain={() => {}} onTitle={() => {}} />);
    return Object.values(GRADE_NOTES).filter((note) => html.includes(note));
  };
  const all = (change: Partial<Turn>) => done.turns.map((turn) => ({ ...turn, ...change }));
  expect(shown(done.turns)).toEqual([GRADE_NOTES.D]);
  expect(shown(all({ finding: "right", confidence: "sure" }))).toEqual([GRADE_NOTES.A]);
  expect(shown(all({ finding: "clown", confidence: "sure" }))).toEqual([GRADE_NOTES.E]);
  expect(shown(all({ disputed: true }))).toEqual([GRADE_NOTES.ungraded]);
  vi.unstubAllGlobals();
});
