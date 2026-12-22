import { expect, test } from "vitest";
import type { Turn } from "../src/core/reducer.js";
import { splitLine, wroteShare } from "../src/core/share.js";

const turn = (finding: Turn["finding"], confidence: Turn["confidence"], disputed = false): Turn => ({
  cardId: "a", answers: [], claim: "", lines: [1], reply: "", finding, confidence, disputed,
});

test("the share is the points out of the maximum, rounded", () => {
  expect(wroteShare([turn("gap", null), turn("gap", null), turn("gap", null)])).toBe(17);
  expect(wroteShare(Array(3).fill(turn("right", "sure")))).toBe(100);
  expect(splitLine(17)).toBe("You 17% · OpenClown 83%");
});

test("a negative score is 0%, and an ungraded run has no share", () => {
  expect(wroteShare(Array(3).fill(turn("clown", "sure")))).toBe(0);
  expect(wroteShare([turn("right", "sure", true), turn("right", "sure", true)])).toBeNull();
});
