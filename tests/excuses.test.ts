import { expect, test } from "vitest";
import { EXCUSES, excuseReply } from "../shared/lines.js";

test("every excuse has its own reply", () => {
  expect(new Set(EXCUSES.map(([, reply]) => reply)).size).toBe(8);
  for (const [excuse, reply] of EXCUSES) expect(excuseReply(excuse)).toBe(reply);
});

test("a typed match ignores case and a final full stop, anything else is explained", () => {
  expect(excuseReply("  Yeah, ALL me ")).toBe("Good. Then this will be quick.");
  expect(excuseReply('define "built"')).toBe("I was about to ask you that.");
  expect(excuseReply("yeah, all me..")).toBe("Good. Explain it.");
  expect(excuseReply("my dog wrote it")).toBe("Good. Explain it.");
});
