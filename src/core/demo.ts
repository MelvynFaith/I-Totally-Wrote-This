import { changedCode } from "../../shared/change.js";
import { PRESS_LINE } from "../../shared/lines.js";
import { PERSONAS } from "../../shared/personas.js";
import type { Card, Confidence, Finding, JudgeRequest, Match, Persona, Reading } from "../../shared/types.js";
import { rng, shuffle } from "./rng.js";
import type { Draft, RunState, Turn } from "./reducer.js";

export const MAX_ANSWER = 300;
export const QUESTIONS = 3;

export const freshDraft: Draft = { answers: [], pressed: false, corrected: false, press: null, pending: null };

export const currentCard = (state: RunState): Card => state.cards.find((c) => c.id === state.order[state.index])!;
export const isChanged = (state: RunState, card: Card) => state.changed?.cardId === card.id;
/** The code and answer as they are now, after any overnight change. */
export const currentCode = (state: RunState, card: Card) => (isChanged(state, card) ? changedCode(card) : card.code);
export const currentAnswer = (state: RunState, card: Card) =>
  isChanged(state, card) ? card.change!.newAnswer : card.answer;

/** Without a reading to name a line: the changed line, or all the key lines. */
const evidenceLines = (state: RunState, card: Card) => (isChanged(state, card) ? [card.change!.line] : card.keyLines);

export function judgeRequest(state: RunState, text: string, persona: Persona = "dry"): JudgeRequest {
  const card = currentCard(state);
  return {
    code: currentCode(state, card),
    start: card.start,
    question: card.question,
    currentAnswer: currentAnswer(state, card),
    oldAnswer: isChanged(state, card) ? card.answer : null,
    clownAnswer: card.id === state.wrongCard ? card.wrongAnswer : null,
    keyLines: card.keyLines,
    text: text.trim().slice(0, MAX_ANSWER),
    earlier: state.draft.answers[0] ?? null,
    ...(persona !== "dry" && { persona }),
  };
}

/**
 * The changed card offers only its new and old answers: its wrong answers were written for the
 * original code and can mean the same as the new one.
 */
export function choices(state: RunState): string[] {
  const card = currentCard(state);
  const list = isChanged(state, card)
    ? [card.change!.newAnswer, card.answer]
    : [card.answer, card.wrongAnswer, card.otherWrong];
  return shuffle([...new Set(list)], rng(state.seed, 10 + state.index));
}

function findingFor(state: RunState, card: Card, match: Exclude<Match, "vague" | "partial">): Finding {
  if (match === "current") return "right";
  if (match === "old") return "yesterday";
  const asked = state.log.some((e) => e.action === "ask" && e.cardId === card.id);
  return match === "clown" && card.id === state.wrongCard && asked ? "clown" : "wrong";
}

function record(state: RunState, turn: Omit<Turn, "cardId" | "answers" | "disputed">, answers = state.draft.answers): RunState {
  const full: Turn = { ...turn, cardId: currentCard(state).id, answers, disputed: false };
  return { ...state, step: "evidence", turns: [...state.turns, full] };
}

export function submit(state: RunState, text: string): RunState {
  const said = text.trim().slice(0, MAX_ANSWER);
  if (!said) return state;
  return { ...state, step: "reading", seq: state.seq + 1, draft: { ...state.draft, answers: [...state.draft.answers, said] } };
}

export function readingFailed(state: RunState): RunState {
  const failures = state.failures + 1;
  return { ...state, step: "choices", failures, choicesOnly: state.choicesOnly || failures >= 2 };
}

export function readingArrived(state: RunState, reading: Reading, persona: Persona = "dry"): RunState {
  const card = currentCard(state);
  const bad =
    (reading.match === "old" && !isChanged(state, card)) || reading.codeLine < card.start || reading.codeLine > card.end;
  if (bad) return readingFailed(state);

  const next = { ...state, failures: 0 };
  const { match, claim, reply, codeLine } = reading;
  const lines = [codeLine];
  if (match === "vague" || match === "partial") {
    if (!state.draft.pressed) {
      return { ...next, step: "pressed", draft: { ...state.draft, pressed: true, press: reading.press || PRESS_LINE } };
    }
    if (match === "vague") {
      return record(next, { claim, lines, reply: reply || PERSONAS[persona].replies.dodged, finding: "dodged", confidence: null });
    }
  }
  const finding = match === "partial" ? "half" : findingFor(state, card, match);
  const pending = { claim, lines, finding, reply: reply || PERSONAS[persona].replies[finding] };
  return { ...next, step: "gamble", draft: { ...state.draft, pending } };
}

export function choose(state: RunState, choice: string, persona: Persona = "dry"): RunState {
  if (!choices(state).includes(choice)) return state;
  const card = currentCard(state);
  const match =
    choice === currentAnswer(state, card)
      ? "current"
      : isChanged(state, card) && choice === card.answer
        ? "old"
        : choice === card.wrongAnswer
          ? "clown"
          : "other";
  const finding = findingFor(state, card, match);
  const pending = { claim: choice, lines: evidenceLines(state, card), finding, reply: PERSONAS[persona].replies[finding] };
  return { ...state, step: "gamble", draft: { ...state.draft, answers: [...state.draft.answers, choice], pending } };
}

export function correct(state: RunState): RunState {
  if (state.draft.corrected) return state;
  const draft = { ...state.draft, corrected: true, pending: null, answers: state.draft.answers.slice(0, -1) };
  return { ...state, step: state.choicesOnly ? "choices" : draft.pressed ? "pressed" : "ask", draft };
}

export function gamble(state: RunState, confidence: Confidence): RunState {
  return record(state, { ...state.draft.pending!, confidence });
}

export function dontKnow(state: RunState, persona: Persona = "dry"): RunState {
  const card = currentCard(state);
  const turn = { claim: "I don't know", lines: evidenceLines(state, card), reply: PERSONAS[persona].replies.gap };
  return record(state, { ...turn, finding: "gap", confidence: null }, [...state.draft.answers, "I don't know"]);
}

const ask = (state: RunState): RunState => ({ ...state, step: state.choicesOnly ? "choices" : "ask", draft: freshDraft });

export function nextQuestion(state: RunState): RunState {
  const index = state.index + 1;
  return index >= state.order.length ? { ...state, scene: "result" } : ask({ ...state, index });
}

/** The first dispute brings the reserve card. The second only strikes the question out. */
export function dispute(state: RunState): RunState {
  const turns = state.turns.map((t, i) => (i === state.turns.length - 1 ? { ...t, disputed: true } : t));
  const struck = { ...state, turns };
  if (turns.filter((t) => t.disputed).length > 1) return nextQuestion(struck);
  const order = state.order.map((id, i) => (i === state.index ? state.reserve : id));
  return ask({ ...struck, order });
}
