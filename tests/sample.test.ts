import { expect, test } from "vitest";
import { SAMPLE_CARDS } from "../shared/sample.js";

test("every sample card points at lines it really shows", () => {
  expect(SAMPLE_CARDS.length).toBeGreaterThanOrEqual(4);
  for (const card of SAMPLE_CARDS) {
    expect(card.code).toHaveLength(card.end - card.start + 1);
    for (const line of card.keyLines) {
      expect(line).toBeGreaterThanOrEqual(card.start);
      expect(line).toBeLessThanOrEqual(card.end);
    }
    if (card.change) {
      const text = card.code[card.change.line - card.start] ?? "";
      expect(text.split(card.change.from)).toHaveLength(2);
    }
  }
});
