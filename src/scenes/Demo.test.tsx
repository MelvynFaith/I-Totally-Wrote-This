import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../../shared/sample.js";
import { initialState, reducer, type Event } from "../core/reducer.js";
import { Demo } from "./Demo.js";

test("impacts stay on evidence and the heavy reaction plays only on first capture", () => {
  let state = initialState;
  const act = (event: Event) => { state = reducer(state, event); };
  const view = () => renderToStaticMarkup(<Demo state={state} dispatch={() => {}} onAnswer={() => {}} />);
  act({ type: "LOAD_SAMPLE", seed: 1, runId: 1, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS });
  act({ type: "COLD_ANSWER", text: "yes" });
  act({ type: "START_NIGHT" });
  act({ type: "GO_TO_DEMO" });
  act({ type: "GO_TO_DEMO" });

  // Repeat an unchanged card to isolate the meter crossing from card selection.
  const card = state.cards.find((c) => c.id !== state.changed?.cardId)!;
  state = { ...state, choicesOnly: true, step: "choices", order: [card.id, card.id, card.id] };
  const start = state;
  expect(view()).toContain("<kbd");
  const changed = state.cards.find((c) => c.id === state.changed?.cardId)!;
  state = { ...start, order: [changed.id] };
  act({ type: "CHOOSE", choice: changed.answer });
  expect(view()).toContain("Idle.gif");
  act({ type: "SURE" });
  expect(view()).toContain("Frustrated.gif");
  expect(view()).toContain("Frustrated.png");

  state = start;
  act({ type: "CHOOSE", choice: card.answer });
  expect(view()).not.toContain("data-impact");
  act({ type: "SURE" });
  expect(view()).toContain('data-impact="win"');
  expect(view()).toContain('data-motion="down"');
  expect(view()).toContain('class="meter-sparks"');

  state = start;
  act({ type: "DONT_KNOW" });
  expect(view()).not.toContain("meter-sparks");

  state = start;
  for (const expected of ["miss", "caught", null]) {
    act({ type: "CHOOSE", choice: card.wrongAnswer });
    expect(view()).not.toContain("data-impact");
    expect(view()).toContain("Idle.gif");
    act({ type: "SURE" });
    expect(view()).toContain(expected === "caught" ? "Objection.gif" : "Angry.gif");
    if (expected) {
      expect(view()).toContain(`data-impact="${expected}"`);
      expect(view()).toContain('data-motion="up"');
    } else {
      expect(view()).not.toContain("data-impact");
      expect(view()).not.toContain("meter-sparks");
    }
    act({ type: "NEXT" });
  }
});
