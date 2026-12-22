import { expect, test } from "vitest";
import type { Finding } from "../shared/types.js";
import { SAMPLE_PROJECT } from "../shared/sample.js";
import { cue, tick } from "../src/core/cue.js";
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

test("the jingle rises for grades A to C and falls otherwise", () => {
  const sound = (turns: Turn[]) => cue(demo("evidence", turns), { ...demo("evidence", turns), scene: "result" });
  const right = turn("right");
  expect(sound([right, right, right])).toBe("pass");
  expect(sound([right, turn("gap"), turn("gap")])).toBe("pass");
  expect(sound([turn("gap"), turn("gap"), turn("gap")])).toBe("fail");
  expect(sound([turn("wrong"), turn("wrong"), turn("wrong")])).toBe("fail");
  expect(sound([{ ...right, disputed: true }, { ...right, disputed: true }])).toBe("fail");
});

test("the lecturer knocks when he appears and when the demo starts", () => {
  const title = initialState;
  const sample: RunState = { ...initialState, runId: 1, scene: "cold", project: SAMPLE_PROJECT };
  expect(cue(title, sample)).toBe("knock");
  const loading: RunState = { ...sample, project: null };
  expect(cue(title, loading)).toBeNull();
  expect(cue(loading, sample)).toBe("knock");
  expect(cue(sample, { ...sample, coldAnswer: "x" })).toBeNull();
  expect(cue({ ...sample, scene: "night" }, { ...sample, scene: "demo" })).toBe("knock");
});

test("reading turns a page and every question to OpenClown chirps the same", () => {
  const night: RunState = { ...initialState, scene: "night" };
  const did = (action: "read" | "ask", cardId: string): RunState => ({
    ...night, log: [{ action, cardId, minute: 0, changed: false }],
  });
  expect(cue(night, did("read", "a"))).toBe("page");
  expect(cue(night, did("ask", "a"))).toBe("chirp");
  expect(cue({ ...night, wrongCard: "a" }, { ...did("ask", "a"), wrongCard: "a" })).toBe("chirp");
});

test("sending an answer whooshes, typed or picked", () => {
  expect(cue(demo("ask"), demo("reading"))).toBe("submit");
  expect(cue(demo("pressed"), demo("reading"))).toBe("submit");
  expect(cue(demo("choices"), demo("gamble"))).toBe("submit");
});

test("the last ten seconds tick once each, the last three higher", () => {
  const heard: string[] = [];
  for (let ms = 12_000; ms > 0; ms -= 200) {
    const sound = tick(ms, ms - 200);
    if (sound) heard.push(sound);
  }
  expect(heard).toEqual([...Array(7).fill("tick"), ...Array(3).fill("tickHigh")]);
});
