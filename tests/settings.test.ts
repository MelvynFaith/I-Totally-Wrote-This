import { afterEach, expect, test, vi } from "vitest";
import { countdown, MODES, parseSettings } from "../src/settings.js";

afterEach(() => vi.useRealTimers());

test("missing or damaged settings fall back to normal with sound", () => {
  const fallback = { mode: "normal", sound: true, persona: "dry" };
  for (const text of [null, "", "nonsense", "null", "{}", '{"mode":"toString","sound":"no"}']) {
    expect(parseSettings(text)).toEqual(fallback);
  }
  // Settings saved before there were lecturers keep their mode and sound.
  expect(parseSettings('{"mode":"thesis","sound":false}')).toEqual({ mode: "thesis", sound: false, persona: "dry" });
  expect(parseSettings('{"mode":"chill","sound":true,"persona":"bro"}').persona).toBe("bro");
});

test("each mode has its time limit", () => {
  expect([MODES.chill.seconds, MODES.normal.seconds, MODES.thesis.seconds]).toEqual([0, 60, 30]);
});

test("the countdown ends once, and a stopped one never does", () => {
  vi.useFakeTimers();
  let left = 0;
  const onZero = vi.fn();
  countdown(30_000, (ms) => (left = ms), onZero);
  vi.advanceTimersByTime(29_800);
  expect([left, onZero.mock.calls.length]).toEqual([200, 0]);
  vi.advanceTimersByTime(60_000);
  expect([left, onZero.mock.calls.length]).toEqual([0, 1]);

  const never = vi.fn();
  countdown(30_000, () => {}, never)();
  vi.advanceTimersByTime(60_000);
  expect(never).not.toHaveBeenCalled();
});
