import { afterEach, expect, test, vi } from "vitest";
import { askJson } from "../api/_llm.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Asks once with no retries, as judge does, and returns the keys used and the outcome. */
async function ask(second: string | undefined, ...statuses: number[]) {
  vi.stubEnv("LLM_API_KEY", "first");
  vi.stubEnv("LLM_API_KEY_2", second);
  const fake = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ choices: [{ message: { content: '{"ok":true}' } }] }, { status: statuses.shift() }),
  );
  vi.stubGlobal("fetch", fake);
  const signal = AbortSignal.timeout(5_000);
  const outcome = await askJson("system", "user", { maxTokens: 10, signal, retries: 0 }).catch(
    (error: Error) => error.message,
  );
  const sent = fake.mock.calls.map(([, init]) => init);
  expect(sent.every((init) => init.signal === signal && init.body === sent[0]!.body)).toBe(true);
  return { keys: sent.map((init) => (init.headers as Record<string, string>).authorization), outcome };
}

test("a working first key is the only one used", async () => {
  expect(await ask("second", 200)).toEqual({ keys: ["Bearer first"], outcome: { ok: true } });
});

test.each([401, 402, 403])("a first key refused with %i falls back to the second", async (status) => {
  expect(await ask("second", status, 200)).toEqual({ keys: ["Bearer first", "Bearer second"], outcome: { ok: true } });
});

test("two refused keys fail after one request each, without naming a key", async () => {
  expect(await ask("second", 401, 403)).toEqual({ keys: ["Bearer first", "Bearer second"], outcome: "provider 403" });
});

test.each([undefined, ""])("without a second key (%j) a refusal is final", async (second) => {
  expect(await ask(second, 401)).toEqual({ keys: ["Bearer first"], outcome: "provider 401" });
});

test.each([429, 500])("status %i never switches keys", async (status) => {
  expect(await ask("second", status)).toEqual({ keys: ["Bearer first"], outcome: `provider ${status}` });
});
