import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../../shared/sample.js";
import { initialState, reducer, type Event } from "../core/reducer.js";
import { Scorecard, verdictText } from "./Scorecard.js";

test("disputes clear the replaced score and copied results leave out player and project text", () => {
  let state = initialState;
  const act = (event: Event) => { state = reducer(state, event); };
  const view = () => renderToStaticMarkup(<Scorecard state={state} />);
  act({ type: "LOAD_SAMPLE", seed: 3, runId: 1, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS });
  act({ type: "COLD_ANSWER", text: "private opening" });
  act({ type: "START_NIGHT" });
  act({ type: "GO_TO_DEMO" });
  act({ type: "GO_TO_DEMO" });
  act({ type: "DONT_KNOW" });
  expect(view()).toContain("+5");
  act({ type: "DISPUTE" });
  expect(view()).not.toContain("+5");
  for (let i = 0; i < 3; i++) {
    act({ type: "DONT_KNOW" });
    act({ type: "NEXT" });
  }
  expect(state.scene).toBe("result");
  expect(verdictText(state)).toBe("I Totally Wrote This\n⬜⬜⬜  Grade D · 15/90\nLARP 30/100\nLecturer's verdict: you wrote 17% of this.\nYou 17% · OpenClown 83%");
});
