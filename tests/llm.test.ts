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

test.each([401, 402, 403, 429])("a first key refused with %i falls back to the second", async (status) => {
  expect(await ask("second", status, 200)).toEqual({ keys: ["Bearer first", "Bearer second"], outcome: { ok: true } });
});

test("two refused keys fail after one request each, without naming a key", async () => {
  expect(await ask("second", 401, 403)).toEqual({ keys: ["Bearer first", "Bearer second"], outcome: "provider 403" });
});

test.each([undefined, ""])("without a second key (%j) a refusal is final", async (second) => {
  expect(await ask(second, 401)).toEqual({ keys: ["Bearer first"], outcome: "provider 401" });
});

test("a stalled try is abandoned and repeated within the time limit", async () => {
  vi.stubEnv("LLM_API_KEY_2", "");
  let calls = 0;
  vi.stubGlobal("fetch", (_url: string, { signal }: { signal: AbortSignal }) =>
    calls++ === 0
      ? new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)))
      : Promise.resolve(Response.json({ choices: [{ message: { content: '{"ok":true}' } }] })),
  );
  const options = { maxTokens: 10, signal: AbortSignal.timeout(5_000), retries: 1, tryMs: 20 };
  expect(await askJson("system", "user", options)).toEqual({ ok: true });
  expect(calls).toBe(2);
});

test("after a 429 the retry waits, and gives up if the time runs out first", async () => {
  vi.stubEnv("LLM_API_KEY_2", "");
  vi.useFakeTimers();
  try {
    const statuses = [429, 200, 429];
    const fake = vi.fn(async () =>
      Response.json({ choices: [{ message: { content: '{"ok":true}' } }] }, { status: statuses.shift() }),
    );
    vi.stubGlobal("fetch", fake);
    const time = new AbortController();
    const options = { maxTokens: 10, signal: time.signal, retries: 1 };
    const first = askJson("system", "user", options);
    await vi.advanceTimersByTimeAsync(4_900);
    expect(fake).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(await first).toEqual({ ok: true });

    const second = askJson("system", "user", options).catch((error: Error) => error.message);
    await vi.advanceTimersByTimeAsync(100);
    time.abort();
    expect(await second).toBe("provider 429");
    expect(fake).toHaveBeenCalledTimes(3);
  } finally {
    vi.useRealTimers();
  }
});

test("a provider error never switches keys", async () => {
  expect(await ask("second", 500)).toEqual({ keys: ["Bearer first"], outcome: "provider 500" });
});
