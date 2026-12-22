// The contract between the browser and the server. Change it only together.

export type Lens = "line" | "why" | "whatif";

export interface Change {
  /** Line number in the original file. */
  line: number;
  /** Exact text that appears once on that line. */
  from: string;
  to: string;
  newAnswer: string;
}

export interface Card {
  id: string;
  lens: Lens;
  title: string;
  /** One plain-English line for people who do not read code. */
  label: string;
  path: string;
  start: number;
  end: number;
  /** Copied from the real file by our code, never from the AI. */
  code: string[];
  question: string;
  answer: string;
  keyLines: number[];
  goodSummary: string;
  wrongSummary: string;
  /** What someone would answer after believing wrongSummary. */
  wrongAnswer: string;
  otherWrong: string;
  readmeQuote?: string;
  change: Change | null;
}

export interface Project {
  owner: string;
  name: string;
  commit: string;
  sample: boolean;
}

export interface SourceFile {
  path: string;
  text: string;
}

export type ApiErrorCode = "bad_url" | "not_found" | "no_code" | "no_cards" | "busy" | "bad_request";
export interface ApiError {
  error: ApiErrorCode;
}

// POST /api/project
export interface ProjectRequest {
  url: string;
}
export interface ProjectResponse {
  project: Project;
  /** Up to 200 names for the cold open. */
  fileNames: string[];
  files: SourceFile[];
  readme: string | null;
}

// POST /api/cards
export interface CardsRequest {
  project: Project;
  files: SourceFile[];
  readme: string | null;
}
export interface CardsResponse {
  cards: Card[];
}

// POST /api/judge
/** How the lecturer talks. It never changes the questions, judging or points. */
export type Persona = "dry" | "parent" | "bro";

export interface JudgeRequest {
  /** Current code, after the overnight change if this card changed. */
  code: string[];
  start: number;
  question: string;
  currentAnswer: string;
  /** Only when this card changed. */
  oldAnswer: string | null;
  /** Only when this is the card OpenClown lied about. */
  clownAnswer: string | null;
  keyLines: number[];
  text: string;
  /** The first answer, when this is the reply to being pressed. */
  earlier: string | null;
  /** Missing or unknown means "dry". */
  persona?: Persona;
}

export type Match = "current" | "partial" | "old" | "clown" | "other" | "vague";

export interface Reading {
  claim: string;
  match: Match;
  playerQuote: string;
  codeLine: number;
  reply: string;
  press: string | null;
}
/** null means our reading failed a check: show the three choices, never blame the player. */
export interface JudgeResponse {
  reading: Reading | null;
}

export type Finding = "right" | "half" | "yesterday" | "clown" | "wrong" | "dodged" | "gap";
export type Confidence = "sure" | "think";
export type Grade = "A" | "B" | "C" | "D" | "E";
