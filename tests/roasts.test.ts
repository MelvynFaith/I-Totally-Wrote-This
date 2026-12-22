import { expect, test } from "vitest";
import { WAITING_LINES } from "../shared/lines.js";
import { roasts } from "../src/core/roasts.js";

const found = (text: string, fileNames: string[] = ["src/a.ts"], readme: string | null = null) => ({
  files: [{ path: "src/a.ts", text }],
  fileNames,
  readme,
});
const only = (...args: Parameters<typeof found>) => roasts(found(...args)).slice(0, -WAITING_LINES.length - 1);

test("with nothing to tease, only the totals and the waiting lines are left", () => {
  const totals = "I opened 1 file, 2 lines. Point to one you remember writing.";
  expect(roasts(found("const a = 1;\nconst b = 2;\n"))).toEqual([totals, ...WAITING_LINES]);
});

test("counts across the opened files, in the singular too", () => {
  expect(only("console.log(1);\nconsole.log(2); // TODO later")).toEqual([
    "2 console.logs in the files I opened. Were you expecting someone?",
    "1 TODO in the files I opened. Today would be good.",
  ]);
  expect(only("try { a(); } catch (e) {}\ntry { b(); } catch { }")).toEqual([
    "2 empty catch blocks in the files I opened. What you don't know can't hurt you.",
  ]);
  expect(only("const todos = []; myconsole.logger(1);")).toEqual([]);
});

test("a second file is mentioned only without its first, and only with a generic name", () => {
  expect(only("", ["src/utils2.js"])).toEqual(["utils2.js. What happened to the first one?"]);
  expect(only("", ["src/utils2.js", "lib/Utils.js"])).toEqual([]);
  expect(only("", ["src/budi2.js"])).toEqual([]);
});

test("the README and a long file", () => {
  expect(only("", [], "# My app\n\n")).toEqual(["Your README is one line. Bold."]);
  expect(only("", [], "# My app\nIt runs.")).toEqual([]);
  expect(only("", [], "")).toEqual([]);
  expect(only("a\n".repeat(400))).toEqual(["One file I opened has 400 lines. I hope you brought water."]);
  expect(only("a\n".repeat(399))).toEqual([]);
});

test("never quotes what is in a file", () => {
  expect(roasts(found("console.log('SECRET budi@example.com') // TODO SECRET", [], "SECRET")).join()).not.toMatch(/SECRET|budi/);
});
