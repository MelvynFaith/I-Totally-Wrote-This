import type { Card, Change, JudgeRequest, Match, Reading, SourceFile } from "./types.js";

const MATCHES: Match[] = ["current", "partial", "old", "clown", "other", "vague"];

const squash = (text: string) => text.replace(/\s+/g, " ").trim();
const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const fits = (value: unknown, maxWords: number): value is string =>
  isText(value) && squash(value).split(" ").length <= maxWords;

/** The player's own words for this quote, or null if they never wrote it. */
function findQuote(quote: unknown, texts: (string | null)[]): string | null {
  if (!isText(quote)) return null;
  const wanted = squash(quote).toLowerCase();
  for (const text of texts) {
    const own = squash(text ?? "");
    const at = own.toLowerCase().indexOf(wanted);
    if (at >= 0) return own.slice(at, at + wanted.length);
  }
  return null;
}

/** null means the reading cannot be trusted. An unusable reply becomes "" and an unusable press null. */
export function checkReading(raw: any, request: JudgeRequest): Reading | null {
  const playerQuote = findQuote(raw?.playerQuote, [request.text, request.earlier]);
  if (playerQuote === null || !isText(raw.claim) || !MATCHES.includes(raw.match)) return null;
  const match: Match = raw.match;
  const line = raw.codeLine;
  if (!Number.isInteger(line) || line < request.start || line >= request.start + request.code.length) return null;
  if (match === "old" && request.oldAnswer === null) return null;
  if (match === "clown" && request.clownAnswer === null) return null;
  const canPress = match === "vague" || match === "partial";
  return {
    claim: raw.claim,
    match,
    playerQuote,
    codeLine: line,
    reply: fits(raw.reply, 45) ? raw.reply : "",
    press: canPress && fits(raw.press, 45) ? raw.press : null,
  };
}

/** Limits the prompt asks for. Code allows half as much again, because AIs count words badly. */
const WORDS = { title: 4, label: 12, question: 30, answer: 30, summary: 40 };
const withinLimit = (value: unknown, limit: number) => fits(value, limit * 1.5);
const sameText = (a: string, b: string) => squash(a).toLowerCase() === squash(b).toLowerCase();

function checkChange(raw: any, card: Card): Change | null {
  if (!raw || !card.keyLines.includes(raw.line)) return null;
  const { line, from, to, newAnswer } = raw;
  if (!isText(from) || typeof to !== "string" || !withinLimit(newAnswer, WORDS.answer)) return null;
  if (card.code[line - card.start]!.split(from).length !== 2) return null;
  if (to === from || to.length > 60 || /[\r\n]/.test(to) || sameText(newAnswer, card.answer)) return null;
  return { line, from, to, newAnswer };
}

function checkCard(raw: any, files: SourceFile[]): Card | null {
  const file = files.find((f) => f.path === raw?.path);
  if (!file) return null;
  const lines = file.text.split(/\r?\n/);
  const { start, end, keyLines } = raw;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > lines.length) return null;
  if (end - start + 1 < 4 || end - start + 1 > 12) return null;
  if (!Array.isArray(keyLines) || keyLines.length < 1 || keyLines.length > 3) return null;
  if (!keyLines.every((line) => Number.isInteger(line) && line >= start && line <= end)) return null;
  const { title, label, question, answer, goodSummary, wrongSummary, wrongAnswer, otherWrong } = raw;
  const lengthsFit =
    withinLimit(title, WORDS.title) &&
    withinLimit(label, WORDS.label) &&
    withinLimit(question, WORDS.question) &&
    [answer, wrongAnswer, otherWrong].every((text) => withinLimit(text, WORDS.answer)) &&
    [goodSummary, wrongSummary].every((text) => withinLimit(text, WORDS.summary));
  if (!lengthsFit || sameText(answer, wrongAnswer) || sameText(answer, otherWrong)) return null;
  const card: Card = {
    id: "",
    lens: "line",
    title,
    label,
    path: file.path,
    start,
    end,
    code: lines.slice(start - 1, end),
    question,
    answer,
    keyLines,
    goodSummary,
    wrongSummary,
    wrongAnswer,
    otherWrong,
    change: null,
  };
  card.change = checkChange(raw.change, card);
  return card;
}

/** Keeps the cards that really match the files. A bad change is removed and its card kept. */
export function checkCards(raw: any, files: SourceFile[]): Card[] {
  const kept: Card[] = [];
  for (const item of Array.isArray(raw?.cards) ? raw.cards : []) {
    const card = checkCard(item, files);
    if (!card) continue;
    if (kept.some((k) => k.path === card.path && k.start <= card.end && card.start <= k.end)) continue;
    kept.push({ ...card, id: `card-${kept.length}` });
  }
  return kept;
}
