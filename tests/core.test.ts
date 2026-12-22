import { describe, expect, test } from "vitest";
import { GAMBLE, METER_START } from "../shared/balance.js";
import { changedCode } from "../shared/change.js";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../shared/sample.js";
import type { Match, Reading } from "../shared/types.js";
import { choices, currentCard, judgeRequest } from "../src/core/demo.js";
import { initialState, reducer, type Event, type RunState } from "../src/core/reducer.js";
import { grade, studyList, tally } from "../src/core/result.js";
import { setup } from "../src/core/setup.js";

const run = (state: RunState, ...events: Event[]) => events.reduce(reducer, state);

const night = (seed = 1) =>
  run(
    initialState,
    { type: "LOAD_SAMPLE", runId: 1, seed, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS },
    { type: "COLD_ANSWER", text: "yeah, all me." },
    { type: "START_NIGHT" },
  );

const demo = (seed = 1, ...before: Event[]) => run(night(seed), ...before, { type: "GO_TO_DEMO" }, { type: "GO_TO_DEMO" });

function reading(state: RunState, match: Match): RunState {
  const reply: Reading = { claim: "claim", match, playerQuote: "x", codeLine: currentCard(state).start, reply: "ok", press: null };
  const sent = run(state, { type: "SUBMIT", text: "x" });
  return run(sent, { type: "READING_ARRIVED", runId: sent.runId, seq: sent.seq, reading: reply });
}

/** Moves to the question about the given card. */
function at(state: RunState, cardId: string): RunState {
  while (currentCard(state).id !== cardId) state = run(state, { type: "DONT_KNOW" }, { type: "NEXT" });
  return state;
}

const unchanged = (state: RunState) => state.order.find((id) => id !== state.changed!.cardId && id !== state.wrongCard)!;

describe("night", () => {
  const read = (s: RunState, i = 0): Event => ({ type: "READ", cardId: s.cards[i]!.id });
  const askAbout = (s: RunState, i = 0): Event => ({ type: "ASK_CLOWN", cardId: s.cards[i]!.id });

  test("costs and limits", () => {
    let s = night();
    s = run(s, read(s), askAbout(s));
    expect(s.minute).toBe(75);
    s = run(s, read(s), read(s), askAbout(s), askAbout(s));
    expect(s.minute).toBe(225);
    expect(run(s, read(s)).minute).toBe(225);
    expect(run(s, askAbout(s)).minute).toBe(240);
  });

  test("the change arrives exactly at 3 AM and not before", () => {
    let s = night();
    s = run(s, read(s));
    expect(s.changed).toBeNull();
    s = run(s, read(s));
    expect(s.minute).toBe(120);
    expect(s.changed?.minute).toBe(120);
  });

  test("the change arrives when an action crosses 3 AM, and only once", () => {
    let s = night();
    s = run(s, read(s), askAbout(s), askAbout(s), askAbout(s));
    expect(s.changed).toBeNull();
    s = run(s, read(s));
    expect(s.changed?.minute).toBe(165);
    expect(run(s, read(s, 1)).changed).toBe(s.changed);
  });

  test("it hits the most read card that is not the lie", () => {
    for (let seed = 0; seed < 50; seed++) {
      let s = night(seed);
      const target = s.cards.findIndex((c) => c.change && c.id !== s.wrongCard);
      s = run(s, read(s, target), read(s, target));
      expect(s.changed?.cardId).toBe(s.cards[target]!.id);
    }
  });

  test("leaving early moves to 3 AM and stays in the night", () => {
    let s = run(night(), { type: "GO_TO_DEMO" });
    expect([s.scene, s.minute, s.changed?.minute]).toEqual(["night", 120, 120]);
    s = run(s, { type: "GO_TO_DEMO" });
    expect(s.scene).toBe("demo");
  });

  test("a read that triggers the change shows the old version", () => {
    let s = night();
    s = run(s, read(s), read(s));
    expect(s.open?.changed).toBe(false);
  });
});

test("the overnight change is applied to a copy", () => {
  for (const card of SAMPLE_CARDS) {
    const before = [...card.code];
    const after = changedCode(card);
    expect(card.code).toEqual(before);
    expect(after.filter((line, i) => line !== before[i])).toHaveLength(1);
  }
});

test("over 1,000 seeds the lie is never the changed card", () => {
  for (let seed = 0; seed < 1000; seed++) {
    const { cards, wrongCard } = setup(SAMPLE_CARDS, seed);
    expect(new Set(cards).size).toBe(4);
    const s = demo(seed);
    expect(s.wrongCard).toBe(wrongCard);
    expect(s.changed!.cardId).not.toBe(wrongCard);
    expect([...s.order, s.reserve].sort()).toEqual(cards.map((c) => c.id).sort());
    expect(s.order).toContain(wrongCard);
    expect(s.order).toContain(s.changed!.cardId);
  }
});

describe("findings and score", () => {
  const asked = (seed = 1) => {
    const s = night(seed);
    return demo(seed, { type: "ASK_CLOWN", cardId: s.wrongCard });
  };

  test("every finding and its score", () => {
    const base = asked();
    const cases: [RunState, Match, string][] = [
      [base, "current", "right"],
      [base, "other", "wrong"],
      [at(base, base.changed!.cardId), "old", "yesterday"],
      [at(base, base.wrongCard), "clown", "clown"],
    ];
    for (const [state, match, finding] of cases) {
      for (const type of ["SURE", "THINK_SO"] as const) {
        const s = run(reading(state, match), { type });
        const turn = s.turns.at(-1)!;
        expect(turn.finding).toBe(finding);
        const score = GAMBLE[finding as keyof typeof GAMBLE][turn.confidence!];
        expect(tally([turn])).toMatchObject({ points: score.points, meter: METER_START + score.meter });
      }
    }
    const half = run(reading(reading(base, "partial"), "partial"), { type: "SURE" });
    expect(half.turns[0]!.finding).toBe("half");
    expect(tally(half.turns).points).toBe(15);
    expect(tally(run(base, { type: "DONT_KNOW" }).turns)).toMatchObject({ points: 5, meter: 30 });
  });

  test("vague twice is Dodged, with no gamble", () => {
    const once = reading(demo(), "vague");
    expect([once.step, once.turns.length]).toEqual(["pressed", 0]);
    const twice = reading(once, "vague");
    expect([twice.step, twice.turns[0]!.finding]).toEqual(["evidence", "dodged"]);
    expect(tally(twice.turns)).toMatchObject({ points: 0, meter: 45 });
  });

  test("Believed the clown needs the lie and a question about it", () => {
    const base = demo();
    const notAsked = reading(at(base, base.wrongCard), "clown");
    expect(notAsked.draft.pending?.finding).toBe("wrong");
    const s = asked();
    expect(reading(at(s, unchanged(s)), "clown").draft.pending?.finding).toBe("wrong");
    expect(reading(at(s, s.wrongCard), "clown").draft.pending?.finding).toBe("clown");
  });

  test("points and meter are recomputed, skipping disputed turns", () => {
    let s = run(reading(demo(), "other"), { type: "SURE" });
    expect(tally(s.turns).points).toBe(-15);
    s = run(s, { type: "DISPUTE" });
    expect(tally(s.turns)).toEqual({ points: 0, meter: 30, caught: false });
    const bad = { ...s.turns[0]!, disputed: false };
    expect(tally([bad, bad]).caught).toBe(true);
  });

  test("the first dispute brings the reserve card, the second removes the grade", () => {
    let s = run(demo(), { type: "DONT_KNOW" });
    const reserve = s.reserve;
    s = run(s, { type: "DISPUTE" });
    expect([s.index, currentCard(s).id, s.step]).toEqual([0, reserve, "ask"]);
    expect(grade(s.turns)).not.toBeNull();
    s = run(s, { type: "DONT_KNOW" }, { type: "DISPUTE" });
    expect(s.index).toBe(1);
    expect(grade(s.turns)).toBeNull();
  });

  test("three nonsense answers score below three I don't knows", () => {
    let nonsense = demo();
    let honest = demo();
    for (let i = 0; i < 3; i++) {
      nonsense = run(reading(reading(nonsense, "vague"), "vague"), { type: "NEXT" });
      honest = run(honest, { type: "DONT_KNOW" }, { type: "NEXT" });
    }
    expect([nonsense.scene, honest.scene]).toEqual(["result", "result"]);
    expect(tally(nonsense.turns).points).toBeLessThan(tally(honest.turns).points);
  });

  test("That's not what I said works once per question", () => {
    let s = run(reading(demo(), "other"), { type: "CORRECT" });
    expect(s.step).toBe("ask");
    s = reading(s, "other");
    expect(run(s, { type: "CORRECT" })).toBe(s);
  });

  test("the study list keeps to what was not known", () => {
    let s = demo();
    const first = currentCard(s).id;
    s = run(reading(s, "current"), { type: "SURE" }, { type: "NEXT" });
    s = run(s, { type: "DONT_KNOW" }, { type: "NEXT" }, { type: "DONT_KNOW" }, { type: "NEXT" });
    const items = studyList(s);
    expect(items.map((i) => i.card.id)).not.toContain(first);
    expect(items.map((i) => i.card.id)).toContain(s.reserve);
    expect(items).toHaveLength(3);
  });
});

describe("the judge and its fallback", () => {
  test("old and clown answers are sent only for their own cards", () => {
    const base = demo();
    for (const id of base.order) {
      const request = judgeRequest(at(base, id), "x");
      expect(request.oldAnswer !== null).toBe(id === base.changed!.cardId);
      expect(request.clownAnswer !== null).toBe(id === base.wrongCard);
    }
  });

  test("late replies are ignored", () => {
    const sent = run(demo(), { type: "SUBMIT", text: "x" });
    expect(run(sent, { type: "READING_FAILED", runId: sent.runId, seq: sent.seq - 1 })).toBe(sent);
    expect(run(sent, { type: "READING_FAILED", runId: sent.runId + 1, seq: sent.seq })).toBe(sent);
  });

  test("two failures in a row finish the run on choices", () => {
    let s = demo();
    for (let i = 0; i < 2; i++) {
      const sent = run(s, { type: "SUBMIT", text: "x" });
      s = run(sent, { type: "READING_FAILED", runId: sent.runId, seq: sent.seq });
      expect(s.step).toBe("choices");
      s = run(s, { type: "CHOOSE", choice: choices(s)[0]! }, { type: "SURE" }, { type: "NEXT" });
    }
    expect([s.choicesOnly, s.step]).toEqual([true, "choices"]);
    s = run(s, { type: "CHOOSE", choice: choices(s)[0]! }, { type: "THINK_SO" }, { type: "NEXT" });
    expect(s.scene).toBe("result");
  });

  test("the changed card offers its new and old answers", () => {
    const base = demo();
    const s = at(base, base.changed!.cardId);
    const card = currentCard(s);
    expect(choices(s).sort()).toEqual([card.answer, card.change!.newAnswer].sort());
  });
});
