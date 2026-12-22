import { renderToStaticMarkup as render } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../../shared/sample.js";
import { initialState, reducer, type Event } from "../core/reducer.js";
import { ColdOpen } from "./ColdOpen.js";
import { Demo } from "./Demo.js";
import { Night } from "./Night.js";
import { Result } from "./Result.js";
import { Title } from "./Title.js";

const noop = () => {};

test("the classroom layout persists through the opening, defence and replay", () => {
  vi.stubGlobal("window", { location: { search: "" } });
  try {
    expect(render(<Title onSample={noop} onRepo={noop} />)).toContain("desk-walker");
  } finally {
    vi.unstubAllGlobals();
  }

  let state = initialState;
  const act = (event: Event) => { state = reducer(state, event); };
  const opening = () => render(<ColdOpen state={state} dispatch={noop} roasts={[]} onBack={noop} onSample={noop} />);
  act({ type: "LOAD_SAMPLE", runId: 1, seed: 1, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS });
  const first = opening();
  expect(first).toContain('class="cold classroom"');
  expect(first).toContain('class="opening-input"');
  expect(first.match(/type="button"/g)).toHaveLength(4);
  act({ type: "COLD_ANSWER", text: "yes" });
  expect(opening()).toContain("Open your laptop");
  act({ type: "START_NIGHT" });
  expect(render(<Night state={state} dispatch={noop} />)).toContain("time-slots");
  act({ type: "GO_TO_DEMO" });
  const interruption = render(<Night state={state} dispatch={noop} />);
  expect(interruption).toContain('aria-label="3:00 AM"');
  expect(interruption).toContain("Your real repo is untouched.");
  expect(interruption).toContain("what did you do");
  act({ type: "GO_TO_DEMO" });
  expect(render(<Demo state={state} dispatch={noop} onAnswer={noop} />)).toContain('class="demo classroom"');
  for (let i = 0; i < 3; i++) {
    act({ type: "DONT_KNOW" });
    act({ type: "NEXT" });
  }
  expect(render(<Result state={state} onAgain={noop} onTitle={noop} />)).toContain("DeskClown.png");
  act({ type: "RESTART", runId: 2, seed: 2 });
  expect(opening()).toContain('class="cold classroom"');
});
