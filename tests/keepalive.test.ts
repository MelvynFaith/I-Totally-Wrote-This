import { expect, test } from "vitest";
import { keepAlive } from "../api/_http.js";

const later = (ms: number, value: object, status = 200) =>
  new Promise<Response>((done) => setTimeout(() => done(Response.json(value, { status })), ms));

test("a quick reply is passed on untouched, with its status", async () => {
  const reply = await keepAlive(later(0, { error: "no_code" }, 422), 50);
  expect(reply.status).toBe(422);
  expect(await reply.json()).toEqual({ error: "no_code" });
});

test("a slow reply is preceded by spaces and is still valid JSON", async () => {
  const text = await (await keepAlive(later(120, { cards: [1] }), 20)).text();
  expect(text).toMatch(/^ {3,}\{/);
  expect(JSON.parse(text)).toEqual({ cards: [1] });
});

test("a slow failure keeps its error field", async () => {
  const reply = await keepAlive(later(60, { error: "busy" }, 503), 20);
  expect(await reply.json()).toEqual({ error: "busy" });
});

test("a reader who leaves stops the heartbeat", async () => {
  const reply = await keepAlive(later(60, { cards: [] }), 20);
  await reply.body!.cancel();
});
