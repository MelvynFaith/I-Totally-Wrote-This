import type { ApiErrorCode, Card, Confidence, Finding, Project, Reading, Persona } from "../../shared/types.js";
import { choose, correct, dispute, dontKnow, freshDraft, gamble, nextQuestion, readingArrived, readingFailed, submit } from "./demo.js";
import { act, goToDemo } from "./night.js";
import { canPlay, setup } from "./setup.js";

export type Scene = "title" | "cold" | "night" | "demo" | "result";
export type Step = "ask" | "reading" | "pressed" | "choices" | "gamble" | "evidence";

export interface Turn {
  cardId: string;
  answers: string[];
  claim: string;
  /** Lines of the card that settle it. */
  lines: number[];
  reply: string;
  finding: Finding;
  confidence: Confidence | null;
  disputed: boolean;
}

export interface Draft {
  answers: string[];
  pressed: boolean;
  corrected: boolean;
  press: string | null;
  pending: { claim: string; lines: number[]; reply: string; finding: Finding } | null;
}

export interface LogEntry {
  action: "read" | "ask";
  cardId: string;
  minute: number;
  /** Which version of the card was seen. */
  changed: boolean;
}

export interface RunState {
  runId: number;
  seed: number;
  /** Who asks the questions. Changes his words only, never a finding, a score or a card. */
  persona: Persona;
  scene: Scene;
  project: Project | null;
  fileNames: string[];
  loadError: ApiErrorCode | null;
  deck: Card[];
  coldAnswer: string | null;
  cards: Card[];
  wrongCard: string;
  changed: { cardId: string; minute: number } | null;
  minute: number;
  log: LogEntry[];
  /** The card whose code is on screen at night, in the version that was read. */
  open: { cardId: string; changed: boolean } | null;
  order: string[];
  reserve: string;
  index: number;
  step: Step;
  draft: Draft;
  /** Number of the latest request to the judge, so late replies are ignored. */
  seq: number;
  failures: number;
  choicesOnly: boolean;
  turns: Turn[];
}

export type Event =
  | { type: "LOAD_SAMPLE"; runId: number; seed: number; persona?: Persona; project: Project; cards: Card[] }
  | { type: "LOAD_REPO"; runId: number; seed: number; persona?: Persona }
  | { type: "PROJECT_ARRIVED"; runId: number; project: Project; fileNames: string[] }
  | { type: "CARDS_ARRIVED"; runId: number; cards: Card[] }
  | { type: "LOAD_FAILED"; runId: number; code: ApiErrorCode }
  | { type: "COLD_ANSWER"; text: string }
  | { type: "START_NIGHT" }
  | { type: "READ" | "ASK_CLOWN"; cardId: string }
  | { type: "GO_TO_DEMO" }
  | { type: "SUBMIT"; text: string }
  | { type: "DONT_KNOW" }
  | { type: "READING_ARRIVED"; runId: number; seq: number; reading: Reading }
  | { type: "READING_FAILED"; runId: number; seq: number }
  | { type: "CHOOSE"; choice: string }
  | { type: "SURE" | "THINK_SO" | "CORRECT" | "DISPUTE" | "NEXT" | "TO_TITLE" }
  | { type: "RESTART"; runId: number; seed: number; persona?: Persona };

export const initialState: RunState = {
  runId: 0,
  seed: 0,
  persona: "dry",
  scene: "title",
  project: null,
  fileNames: [],
  loadError: null,
  deck: [],
  coldAnswer: null,
  cards: [],
  wrongCard: "",
  changed: null,
  minute: 0,
  log: [],
  open: null,
  order: [],
  reserve: "",
  index: 0,
  step: "ask",
  draft: freshDraft,
  seq: 0,
  failures: 0,
  choicesOnly: false,
  turns: [],
};

const deal = (state: RunState, deck: Card[]): RunState => ({ ...state, deck, ...setup(deck, state.seed) });

export function reducer(state: RunState, event: Event): RunState {
  const { scene, step } = state;
  const answering = scene === "demo" && (step === "ask" || step === "pressed");
  const awaited = (e: { runId: number; seq: number }) =>
    scene === "demo" && step === "reading" && e.runId === state.runId && e.seq === state.seq;
  const loading = (e: { runId: number }) => scene === "cold" && e.runId === state.runId && !state.cards.length;

  switch (event.type) {
    case "LOAD_SAMPLE":
      return deal({ ...initialState, runId: event.runId, seed: event.seed, persona: event.persona ?? "dry", scene: "cold", project: event.project }, event.cards);
    case "LOAD_REPO":
      return { ...initialState, runId: event.runId, seed: event.seed, persona: event.persona ?? "dry", scene: "cold" };
    case "PROJECT_ARRIVED":
      return loading(event) ? { ...state, project: event.project, fileNames: event.fileNames } : state;
    case "CARDS_ARRIVED":
      if (!loading(event)) return state;
      return canPlay(event.cards) ? deal(state, event.cards) : { ...state, loadError: "no_cards" };
    case "LOAD_FAILED":
      return loading(event) ? { ...state, loadError: event.code } : state;
    case "COLD_ANSWER":
      return scene === "cold" && state.project ? { ...state, coldAnswer: event.text.trim().slice(0, 80) } : state;
    case "START_NIGHT":
      return scene === "cold" && state.cards.length && state.coldAnswer !== null ? { ...state, scene: "night" } : state;
    case "READ":
      return scene === "night" ? act(state, "read", event.cardId) : state;
    case "ASK_CLOWN":
      return scene === "night" ? act(state, "ask", event.cardId) : state;
    case "GO_TO_DEMO":
      if (scene !== "night") return state;
      return state.choicesOnly && state.changed ? { ...goToDemo(state), step: "choices" } : goToDemo(state);
    case "SUBMIT":
      return answering ? submit(state, event.text) : state;
    case "DONT_KNOW":
      return answering || (scene === "demo" && step === "choices") ? dontKnow(state, state.persona) : state;
    case "READING_ARRIVED":
      return awaited(event) ? readingArrived(state, event.reading, state.persona) : state;
    case "READING_FAILED":
      return awaited(event) ? readingFailed(state) : state;
    case "CHOOSE":
      return scene === "demo" && step === "choices" ? choose(state, event.choice, state.persona) : state;
    case "SURE":
    case "THINK_SO":
      return scene === "demo" && step === "gamble" ? gamble(state, event.type === "SURE" ? "sure" : "think") : state;
    case "CORRECT":
      return scene === "demo" && step === "gamble" ? correct(state) : state;
    case "DISPUTE":
      return scene === "demo" && step === "evidence" ? dispute(state) : state;
    case "NEXT":
      return scene === "demo" && step === "evidence" ? nextQuestion(state) : state;
    case "RESTART":
      if (scene !== "result") return state;
      return deal({ ...initialState, runId: event.runId, seed: event.seed, persona: event.persona ?? "dry", scene: "cold", project: state.project }, state.deck);
    case "TO_TITLE":
      return { ...initialState, runId: state.runId };
  }
}
