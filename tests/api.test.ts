import { afterEach, expect, test, vi } from "vitest";
import { fetchProject } from "../src/api.js";

afterEach(() => vi.unstubAllGlobals());

test.each([
  ["our own error code", Response.json({ error: "no_code" }, { status: 422 }), "no_code"],
  ["another service's JSON error", Response.json({ error: { code: "429" } }, { status: 429 }), "busy"],
  ["an unknown code", Response.json({ error: "constructor" }, { status: 500 }), "busy"],
  ["a page that is not JSON", new Response("Too Many Requests", { status: 429 }), "busy"],
])("%s becomes an error the game has words for", async (_name, reply, code) => {
  vi.stubGlobal("fetch", async () => reply);
  await expect(fetchProject("x")).rejects.toMatchObject({ code });
});
