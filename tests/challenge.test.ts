import { expect, test } from "vitest";
import { SAMPLE_PROJECT } from "../shared/sample.js";
import { challengedRepo, challengeText } from "../src/core/challenge.js";

test("a challenge link opens the same repo", () => {
  const text = challengeText({ owner: "some-one", name: "my_repo.js", commit: "abc", sample: false });
  expect(text).toBe("Think you know my code better than I do?\nhttps://itotallywrotethis.app/?repo=some-one/my_repo.js");
  expect(challengedRepo(new URL(text.split("\n")[1]!).search)).toBe("some-one/my_repo.js");
});

test("the sample challenge has no repo", () => {
  expect(challengeText(SAMPLE_PROJECT)).toBe("Think you can beat me?\nhttps://itotallywrotethis.app");
});

test.each([
  "",
  "?repo=",
  "?repo=owner",
  "?repo=owner/",
  "?repo=/name",
  "?repo=owner/name/tree",
  "?repo=owner/..",
  "?repo=-owner/name",
  "?repo=own_er/name",
  "?repo=owner/na me",
  "?repo=owner/name%0A",
  "?repo=owner/<script>",
  "?repo=https://github.com/owner/name",
  `?repo=owner/${"a".repeat(101)}`,
])("ignores %j", (search) => {
  expect(challengedRepo(search)).toBeNull();
});
