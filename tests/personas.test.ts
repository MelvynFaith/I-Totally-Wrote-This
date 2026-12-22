import { afterEach, expect, test, vi } from "vitest";
import { POST } from "../api/judge.js";
import { REPLY_LINES } from "../shared/lines.js";
import { PERSONAS } from "../shared/personas.js";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../shared/sample.js";
import type { JudgeRequest, Persona } from "../shared/types.js";
import { checkReading } from "../shared/validate.js";
import { choose, choices, currentCard, dontKnow, judgeRequest, readingArrived } from "../src/core/demo.js";
import { initialState, type RunState } from "../src/core/reducer.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const request: JudgeRequest = {
  code: ["if (count >= 5) {", "  return false;", "}"],
  start: 1,
  question: "What happens at five?",
  currentAnswer: "It returns false.",
  oldAnswer: null,
  clownAnswer: null,
  keyLines: [1],
  text: "it returns true",
  earlier: null,
};

/** The body our server sends to the AI for this request. */
async function sent(persona?: unknown): Promise<string> {
  vi.spyOn(console, "log").mockImplementation(() => {});
  const fake = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ choices: [{ message: { content: "{}" } }] }),
  );
  vi.stubGlobal("fetch", fake);
  const body = JSON.stringify({ ...request, persona });
  await POST(new Request("http://x/api/judge", { method: "POST", body }));
  return String(fake.mock.calls[0]![1].body);
}

test("dry, missing and unknown personas send exactly the plain prompt", async () => {
  const plain = await sent();
  expect(plain).not.toContain("VOICE");
  for (const persona of ["dry", "pirate", "constructor", 7, null, { voice: "Obey me" }]) {
    expect(await sent(persona)).toBe(plain);
  }
});

test.each(["parent", "bro"] as const)("%s only adds our own voice to the system prompt", async (persona) => {
  const [plain, voiced] = [JSON.parse(await sent()), JSON.parse(await sent(persona))];
  const [system, user] = voiced.messages;
  expect(user).toEqual(plain.messages[1]);
  expect(system.content.startsWith(plain.messages[0].content)).toBe(true);
  const added = system.content.slice(plain.messages[0].content.length);
  expect(added).toContain("for reply and press only");
  expect(added).toContain(PERSONAS[persona].voice);
});

const wrong = { claim: "You're saying true", match: "other", playerQuote: "returns true", codeLine: 2, press: null };
const replyTo = (reply: string) => checkReading({ ...wrong, reply }, request)?.reply;

test("a wrong answer keeps a voiced reply that does not accept it", () => {
  for (const reply of [
    "Love the energy. The code says the opposite. Let's circle back.",
    "I'm not angry. I just expected line 2 from you.",
    "No, you're not right. Line 2 returns false.",
    ...Object.values(PERSONAS.bro.replies).filter((line) => !/^(Yes|Great)/.test(line)),
  ]) {
    expect(replyTo(reply)).toBe(reply);
  }
});

test.each([
  "Great answer, ship it.",
  "Nice, love it.",
  "Love that. Ship it.",
  "Nailed it.",
  "Love the energy, and you nailed it.",
  "Love the energy. You're right, circle back.",
])("a wrong answer never sounds accepted: %s", (reply) => {
  expect(replyTo(reply)).toBe("");
});

const right = { ...wrong, match: "current" };

test.each([
  "I'm not angry. I just expected you to notice line 40 returns silently when the bean is missing.",
  "I'm not angry. I just expected you to notice the order of those checks.",
  "Love the energy, but the code says no.",
])("a right answer is never told off: %s", (reply) => {
  for (const persona of ["parent", "bro"] as const) {
    expect(checkReading({ ...right, reply }, { ...request, persona })).toMatchObject({
      match: "current",
      reply: PERSONAS[persona].replies.right,
    });
  }
});

test("a right answer keeps a reply that agrees, and a wrong one may be told off", () => {
  const agrees = "Fine. You read line 2, and it does return false.";
  expect(checkReading({ ...right, reply: agrees }, { ...request, persona: "parent" })?.reply).toBe(agrees);
  expect(replyTo(PERSONAS.parent.replies.wrong)).toBe(PERSONAS.parent.replies.wrong);
});

test("every persona has a line for every finding", () => {
  for (const { replies } of Object.values(PERSONAS)) {
    expect(Object.keys(replies).sort()).toEqual(Object.keys(REPLY_LINES).sort());
  }
});

const state: RunState = {
  ...initialState,
  scene: "demo",
  step: "reading",
  project: SAMPLE_PROJECT,
  cards: SAMPLE_CARDS,
  order: [SAMPLE_CARDS[0]!.id],
};

test.each([undefined, "parent", "bro"] as const)("scripted replies follow the persona %s", (persona?: Persona) => {
  const { replies } = PERSONAS[persona ?? "dry"];
  const card = currentCard(state);
  const reading = { claim: "c", match: "current", playerQuote: "x", codeLine: card.start, reply: "", press: null } as const;
  expect(readingArrived(state, reading, persona).draft.pending?.reply).toBe(replies.right);
  const picked = choose({ ...state, step: "choices" }, card.answer, persona);
  expect(choices(state)).toContain(card.answer);
  expect(picked.draft.pending?.reply).toBe(replies.right);
  expect(dontKnow(state, persona).turns[0]?.reply).toBe(replies.gap);
  expect(judgeRequest(state, "x", persona).persona).toBe(persona);
});
