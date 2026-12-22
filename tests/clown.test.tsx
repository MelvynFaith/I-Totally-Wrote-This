import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CLOWN_OPENERS } from "../shared/lines.js";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../shared/sample.js";
import { opener } from "../src/core/opener.js";
import { initialState, reducer, type Event, type RunState } from "../src/core/reducer.js";
import { Night } from "../src/scenes/Night.js";

const night = (seed: number) => {
  const events: Event[] = [
    { type: "LOAD_SAMPLE", seed, runId: 1, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS },
    { type: "COLD_ANSWER", text: "yes" },
    { type: "START_NIGHT" },
  ];
  return events.reduce(reducer, initialState);
};

test("the opener stays the same whichever summary is the lie", () => {
  const start = night(5);
  const asked = start.cards[0]!;
  const state = reducer(start, { type: "ASK_CLOWN", cardId: asked.id });
  const reply = (wrongCard: string) => {
    const view = { ...state, wrongCard } as RunState;
    const html = renderToStaticMarkup(<Night state={view} dispatch={() => {}} />);
    return CLOWN_OPENERS.filter((line) => html.includes(line));
  };
  expect(reply(asked.id)).toEqual([opener(state.seed, asked.id)]);
  for (const card of state.cards) expect(reply(card.id)).toEqual(reply(asked.id));
});

test("over many runs, every opener is as common on lies as on true summaries", () => {
  const share = { lie: new Map<string, number>(), truth: new Map<string, number>() };
  const runs = 4_000;
  for (let i = 0; i < runs; i++) {
    const { seed, cards, wrongCard } = night(i * 7919);
    for (const { id } of cards) {
      const [group, size] = id === wrongCard ? [share.lie, runs] : [share.truth, runs * 3];
      const line = opener(seed, id);
      group.set(line, (group.get(line) ?? 0) + 1 / size);
    }
  }
  for (const line of CLOWN_OPENERS) {
    expect(share.lie.get(line)).toBeCloseTo(1 / CLOWN_OPENERS.length, 1);
    expect(Math.abs(share.lie.get(line)! - share.truth.get(line)!)).toBeLessThan(0.04);
  }
});
