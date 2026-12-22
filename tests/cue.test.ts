import { expect, test } from "vitest";
import type { Finding } from "../shared/types.js";
import { cue } from "../src/core/cue.js";
import { initialState, type RunState, type Turn } from "../src/core/reducer.js";

const turn = (finding: Finding): Turn => ({
  cardId: "a", answers: ["x"], claim: "x", lines: [1], reply: "x", finding, confidence: "sure", disputed: false,
});
const demo = (step: RunState["step"], turns: Turn[] = []): RunState => ({ ...initialState, scene: "demo", step, turns });

test("the 3 AM change pings once", () => {
  const night: RunState = { ...initialState, scene: "night" };
  const after: RunState = { ...night, changed: { cardId: "a", minute: 120 } };
  expect(cue(night, after)).toBe("ping");
  expect(cue(after, { ...after, minute: 180 })).toBeNull();
});

test.each([["right", "right"], ["wrong", "wrong"], ["clown", "wrong"], ["dodged", "wrong"], ["yesterday", "wrong"], ["gap", null], ["half", null]] as const)(
  "%s evidence plays %s", (finding, sound) => expect(cue(demo("gamble"), demo("evidence", [turn(finding)]))).toBe(sound),
);

test("being caught has its own sound, once", () => {
  const two = [turn("wrong"), turn("wrong")];
  expect(cue(demo("gamble", [turn("wrong")]), demo("evidence", two))).toBe("caught");
  expect(cue(demo("gamble", two), demo("evidence", [...two, turn("wrong")]))).toBe("wrong");
});

test("no sound before the evidence, or when a new run starts", () => {
  expect(cue(demo("reading"), demo("gamble"))).toBeNull();
  expect(cue(demo("gamble"), { ...demo("evidence", [turn("right")]), runId: 9 })).toBeNull();
});

test("the result plays its jingle", () => {
  const end = demo("evidence", [turn("right")]);
  expect(cue(end, { ...end, scene: "result" })).toBe("grade");
});
