import { afterEach, expect, test, vi } from "vitest";
import type { ProjectResponse } from "../shared/types.js";
import { fetchCards } from "../src/api.js";

const found: ProjectResponse = {
  project: { owner: "a", name: "b", commit: "c", sample: false }, fileNames: [], files: [], readme: null,
};
afterEach(() => vi.unstubAllGlobals());

/** Sends each piece after a pause; a null piece means silence until the browser gives up. */
const line = (pieces: (string | null)[], pause = 5) => (_: string, { signal }: RequestInit) =>
  Promise.resolve(new Response(new ReadableStream({
    async start(stream) {
      signal!.addEventListener("abort", () => stream.error(new Error("aborted")));
      for (const piece of pieces) {
        await new Promise((done) => setTimeout(done, pause));
        if (piece === null) return;
        stream.enqueue(new TextEncoder().encode(piece));
      }
      stream.close();
    },
  })));

test("a dead line is tried once more", async () => {
  const fetch = vi.fn().mockImplementationOnce(line([" ", null])).mockImplementationOnce(line([" ", '{"cards":[]}']));
  vi.stubGlobal("fetch", fetch);
  expect(await fetchCards(found, 60)).toEqual({ cards: [] });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("two dead lines end in the usual error", async () => {
  const fetch = vi.fn(line([null]));
  vi.stubGlobal("fetch", fetch);
  await expect(fetchCards(found, 40)).rejects.toMatchObject({ code: "busy" });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("heartbeats keep a slow reply alive, without a second request", async () => {
  const fetch = vi.fn(line([" ", " ", " ", " ", '{"cards":[]}'], 30));
  vi.stubGlobal("fetch", fetch);
  expect(await fetchCards(found, 100)).toEqual({ cards: [] });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("a real failure is not retried", async () => {
  const fetch = vi.fn(line([" ", '{"error":"no_cards"}']));
  vi.stubGlobal("fetch", fetch);
  await expect(fetchCards(found, 60)).rejects.toMatchObject({ code: "no_cards" });
  expect(fetch).toHaveBeenCalledTimes(1);
});
