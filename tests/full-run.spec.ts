import { expect, test } from "@playwright/test";

// Elements are found by role and visible name, so visual changes do not break this.
test("the whole sample plays with the AI blocked, with a dispute and a replay", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let blocked = 0;
  await page.route("**/api/judge", (route) => {
    blocked++;
    return route.abort();
  });
  const button = (name: string | RegExp) => page.getByRole("button", { name });

  await page.goto("/");
  await button("No repo? Defend ours.").click();
  await page.getByRole("textbox", { name: "Your answer" }).fill("yeah, all me.");
  await button("Say it").click();
  await button("Open your laptop").click();

  await button(/Ask OpenClown/).first().click();
  await button(/Read the code/).first().click();
  // Leaving early brings the 3 AM message first and stays in the night.
  await button("Go to the demo").click();
  await button("what did you do").click();
  await expect(page.getByRole("alert").filter({ hasText: "fixed it" })).toBeVisible();
  await button("Go to the demo").click();

  const answer = page.getByRole("textbox", { name: "Your answer, in your own words" });
  const pickPrompt = page.getByText("Pick the answer you would give.");

  async function answerQuestion(number: number) {
    await expect(page.getByText(`Question ${number} of 3`)).toBeVisible();
    await expect(answer.or(pickPrompt)).toBeVisible();
    if (await answer.isVisible()) {
      await answer.fill("It does the thing.");
      await button("Answer").click();
    }
    await expect(pickPrompt).toBeVisible();
    // At this step the only buttons are the choices and "I don't know".
    await page.getByRole("button").filter({ hasNotText: "I don't know" }).first().click();
    await button("I'm sure").click();
    await expect(page.getByText("Your code says", { exact: true })).toBeVisible();
  }

  await answerQuestion(1);
  await button("That's wrong").click();
  // The reserve card takes the same place.
  for (const number of [1, 2, 3]) {
    await answerQuestion(number);
    await button(number < 3 ? "Next question" : "See your result").click();
  }

  await expect(page.getByRole("heading", { name: /Study list/ })).toBeVisible();
  await expect(page.getByText("you disputed this")).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Grade [A-E]/ })).toBeVisible();
  // Two failures in a row, then choices without asking the AI again.
  expect(blocked).toBe(2);

  await button("Play again").click();
  await expect(page.getByText("You built this?")).toBeVisible();
  expect(errors).toEqual([]);
});
