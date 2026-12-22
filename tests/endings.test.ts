import { expect, test } from "vitest";
import { SAMPLE_CARDS } from "../shared/sample.js";
import type { Confidence, Finding } from "../shared/types.js";
import { outcome } from "../src/core/outcome.js";
import { addRun, noRecords, parseRecords } from "../src/core/records.js";
import { initialState, type LogEntry, type RunState, type Turn } from "../src/core/reducer.js";
import { remark } from "../src/core/remark.js";

const turn = (finding: Finding, confidence: Confidence | null = "sure", disputed = false): Turn => ({
  cardId: "a", answers: ["x"], claim: "x", lines: [1], reply: "x", finding, confidence, disputed,
});
const right = turn("right");
const wrong = turn("wrong");
const gap = turn("gap", null);

test.each([
  ["flawless", [right, right, right]],
  [null, [right, right, turn("right", "think")]],
  ["flawless", [turn("wrong", "sure", true), right, right, right]],
  ["honest", [gap, gap, gap]],
  [null, [gap, gap, right]],
  ["caught", [wrong, wrong, turn("clown")]],
  ["clown", [turn("clown"), right, right]],
  [null, [turn("clown", "think"), right, right]],
  ["yesterday", [right, turn("yesterday"), right]],
  ["clown", [turn("clown"), turn("yesterday"), right]],
  [null, [turn("wrong", "sure", true), right, turn("wrong", "sure", true), right]],
] as const)("the ending is %s", (id, turns) => expect(outcome([...turns])).toBe(id));

test("records keep the best run and each ending once", () => {
  const first = addRun(noRecords, [gap, gap, gap]);
  expect(first).toEqual({ best: { grade: "D", points: 15 }, endings: ["honest"] });
  expect(addRun(first, [gap, gap, gap])).toEqual(first);
  const better = addRun(first, [right, right, right]);
  expect(better).toEqual({ best: { grade: "A", points: 90 }, endings: ["honest", "flawless"] });
  expect(addRun(better, [wrong, right, right]).best).toEqual(better.best);
});

test("an ungraded run leaves no record", () => {
  const disputed = turn("wrong", "sure", true);
  expect(addRun(noRecords, [disputed, right, disputed, right])).toBe(noRecords);
});

test("saved records survive a round trip and damage", () => {
  const records = addRun(noRecords, [right, right, right]);
  expect(parseRecords(JSON.stringify(records))).toEqual(records);
  for (const bad of [null, "", "{", "null", "[]", '{"best":{"grade":"Z"}}']) expect(parseRecords(bad)).toEqual(noRecords);
  expect(parseRecords('{"best":null,"endings":["honest","honest","constructor",3]}')).toEqual({ best: null, endings: ["honest"] });
});

const log = (...actions: LogEntry["action"][]): LogEntry[] =>
  actions.map((action) => ({ action, cardId: "a", minute: 0, changed: false }));
const say = (turns: Turn[], more: Partial<RunState> = {}) =>
  remark({ ...initialState, cards: SAMPLE_CARDS, order: ["a", "b", "c"], coldAnswer: "all me", turns, ...more });

test.each([
  ["nothing before the first answer", [], {}, null],
  ["nothing about a disputed answer", [turn("wrong", "sure", true)], {}, null],
  ["asked instead of reading", [wrong], { log: log("ask") }, "asked instead of reading"],
  ["sure and wrong", [wrong], {}, "how sure you were"],
  ["two bluffs in a row", [turn("wrong", "think"), turn("wrong", "think")], { index: 1 }, "two in a row"],
  ["the opening boast on the last question", [turn("wrong", "think")], { index: 2 }, "“all me”"],
  ["the moment of being caught", [wrong, wrong], { index: 1 }, "You did not write this"],
  ["not caught a second time", [wrong, wrong, gap], { index: 2 }, "open the file"],
  ["knew it without preparing", [right], {}, "So you do know it"],
  ["recovered after a bluff", [turn("wrong", "think"), right], { index: 1 }, "Where was this"],
  ["read and right", [right], { log: log("read") }, "did their reading"],
  ["old version", [turn("yesterday")], { log: log("read") }, "Just not recently"],
] as const)("the lecturer remarks: %s", (_name, turns, more, expected) => {
  const said = say([...turns], more as Partial<RunState>);
  if (expected === null) expect(said).toBeNull();
  else expect(said).toContain(expected);
});
