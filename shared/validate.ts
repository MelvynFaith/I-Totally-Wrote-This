import { PERSONAS, personaOf } from "./personas.js";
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

/** Our own names for the answers. The player must never see them. */
const LABEL = /\bclown|\banswer [ABC]\b|\b(current|old|expected|given|correct) answer\b/i;
const speakable = (value: unknown): value is string => fits(value, 45) && !LABEL.test(value);

/** Praise for an answer that our own reading calls wrong: as the opening, or a clear verdict anywhere. */
const PRAISE =
  /^\W*(correct|right|exactly|yes|yep|yeah|yup|true|great|good|nice|awesome|perfect|bingo|boom|nailed|spot on|love (it|that|this)(?! energy))\b|(?<!\bnot )(?<!n't )\b(you(['\u2019]re| are) right|you nailed|nailed it|you got it)\b/i;

/** Telling off an answer that our own reading calls right. */
const SCOLD =
  /\bi['\u2019]?m (not )?(angry|mad|disappointed)\b|\bi (just |only )?expected\b|\bcode (says (no\b|otherwise|the opposite)|disagrees)/i;

/** Words that approve of the code without saying what it does. */
const EMPTY_WORDS = new Set(
  (
    "a an and as at be by do does done for in is it its just of on so that the then this to very well what whatever when will " +
    "answer code controller function method program says should expected intended supposed normal normally " +
    "handle handled handles work worked working works run runs correct correctly fine good great nice ok okay " +
    "proper properly right success successful successfully perfect perfectly"
  ).split(" "),
);

/** Whether the AI found an outcome and the player wrote more than approval, so the code can prove them right or wrong. */
export function namesOutcome(outcome: unknown, request: JudgeRequest): boolean {
  const said = `${request.text} ${request.earlier ?? ""}`.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return isText(outcome) && said.some((word) => !EMPTY_WORDS.has(word));
}

const words = (text: string) => text.match(/[\w$]+/g) ?? [];

/** Whether a text shown to the player names something that is in the secrets but not in the question. */
function givesAway(shown: string, asked: string, secrets: (string | null)[]): boolean {
  const source = secrets.join("\n").toLowerCase();
  const question = asked.toLowerCase();
  const inSource = new Set(words(source));
  const inQuestion = new Set(words(question));
  const names = words(shown).filter((word) => /\d|_|\$|[a-z][A-Z]|^[A-Z]{2,}$/.test(word));
  const quoted = [...shown.matchAll(/["`\u201c]([^"`\u201d]+)["`\u201d]|(?<!\w)'([^']+)'(?!\w)/g)].map((m) => m[1] ?? m[2]!);
  return (
    names.some((name) => inSource.has(name.toLowerCase()) && !inQuestion.has(name.toLowerCase())) ||
    quoted.some((text) => source.includes(text.toLowerCase()) && !question.includes(text.toLowerCase()))
  );
}

/** null means the reading cannot be trusted. An unusable reply becomes "" and an unusable press null. */
export function checkReading(raw: any, request: JudgeRequest): Reading | null {
  const playerQuote = findQuote(raw?.playerQuote, [request.text, request.earlier]);
  if (playerQuote === null || !isText(raw.claim) || LABEL.test(raw.claim) || !MATCHES.includes(raw.match)) return null;
  const match: Match = raw.match;
  const line = raw.codeLine;
  if (!Number.isInteger(line) || line < request.start || line >= request.start + request.code.length) return null;
  if (match === "old" && request.oldAnswer === null) return null;
  if (match === "clown" && request.clownAnswer === null) return null;
  const isWrong = match === "old" || match === "clown" || match === "other";
  const canPress = match === "vague" || match === "partial";
  const secrets = [...request.code, request.currentAnswer, request.oldAnswer, request.clownAnswer];
  // Before the press, a reply to an unfinished answer tends to give the rest away.
  const mayReply = !(canPress && request.earlier === null) && !(isWrong && PRAISE.test(raw.reply));
  const scolds = match === "current" && SCOLD.test(raw.reply);
  const reply = scolds ? PERSONAS[personaOf(request.persona)].replies.right : raw.reply;
  return {
    claim: raw.claim,
    match,
    playerQuote,
    codeLine: line,
    reply: mayReply && speakable(reply) ? reply : "",
    press: canPress && speakable(raw.press) && !givesAway(raw.press, request.question, secrets) ? raw.press : null,
  };
}

/** Limits the prompt asks for. Code allows half as much again, because AIs count words badly. */
const WORDS = { title: 4, label: 12, question: 30, answer: 30, summary: 40 };
const withinLimit = (value: unknown, limit: number) => fits(value, limit * 1.5);
const sameText = (a: string, b: string) => squash(a).toLowerCase() === squash(b).toLowerCase();

const MAX_EDIT = 60;

/** AIs often retype a long line. The same edit, cut to its changed words plus enough to find it once. */
function shrinkEdit(text: string, from: string, to: string): { from: string; to: string } {
  if (to.length <= MAX_EDIT || text.split(from).length !== 2) return { from, to };
  const at = text.indexOf(from);
  const edited = text.slice(0, at) + to + text.slice(at + from.length);
  let left = 0;
  while (left < text.length && text[left] === edited[left]) left++;
  let right = 0;
  const room = Math.min(text.length, edited.length) - left;
  while (right < room && text.at(-1 - right) === edited.at(-1 - right)) right++;
  const isWord = (char: string | undefined) => char !== undefined && /\w/.test(char);
  while (left > 0 && isWord(text[left - 1])) left--;
  while (right > 0 && isWord(text.at(-right))) right--;
  for (;;) {
    const piece = text.slice(left, text.length - right);
    if (piece.trim() !== "" && text.split(piece).length === 2) {
      return { from: piece, to: edited.slice(left, edited.length - right) };
    }
    if (left === 0 && right === 0) return { from, to };
    // Take in the whole word before, then whatever follows.
    if (left > 0) left--;
    else right--;
    while (left > 0 && isWord(text[left]) && isWord(text[left - 1])) left--;
  }
}

/** "FAILED, because of x" and "FAILED, because of y" are the same outcome. */
const outcome = (answer: string) => answer.replace(/[\s,.;]*(\b(because|since|as)\b.*)?$/is, "");

/** Switching a condition off makes later lines run on impossible values, so its new answer is a guess. */
const SWITCHED_OFF = /^\W*((else\s+)?if\W*)?(true|false)\W*$/i;

function checkChange(raw: any, card: Card): Change | null {
  if (!raw || !card.keyLines.includes(raw.line)) return null;
  const { line, newAnswer } = raw;
  if (!isText(raw.from) || typeof raw.to !== "string") return null;
  const { from, to } = shrinkEdit(card.code[line - card.start]!, raw.from, raw.to);
  if (!isText(from) || !withinLimit(newAnswer, WORDS.answer)) return null;
  if (card.code[line - card.start]!.split(from).length !== 2) return null;
  if (SWITCHED_OFF.test(to)) return null;
  if (to === from || to.length > MAX_EDIT || /[\r\n]/.test(to) || sameText(outcome(newAnswer), outcome(card.answer))) return null;
  return { line, from, to, newAnswer };
}

const MAX_LINES = 12;

/** AIs often mark a whole block. Shows the part around the key lines; the later readings see only that part. */
function fitRange(raw: any): { start: number; end: number; keyLines: number[] } {
  const { start, end } = raw;
  const all: number[] = Array.isArray(raw.keyLines) ? raw.keyLines : [];
  const changed = raw.change?.line;
  const keyLines =
    all.length > 3
      ? [...all].sort((a, b) => Number(b === changed) - Number(a === changed)).slice(0, 3).sort((a, b) => a - b)
      : all;
  if (end - start < MAX_LINES || keyLines.length === 0) return { start, end, keyLines };
  const first = Math.min(...keyLines);
  const spare = MAX_LINES - (Math.max(...keyLines) - first + 1);
  if (spare < 0) return { start, end, keyLines };
  const from = Math.min(Math.max(start, first - Math.ceil(spare / 2)), end - MAX_LINES + 1);
  return { start: from, end: from + MAX_LINES - 1, keyLines };
}

function checkCard(raw: any, files: SourceFile[]): Card | null {
  const file = files.find((f) => f.path === raw?.path);
  if (!file) return null;
  const lines = file.text.split(/\r?\n/);
  const { start, end, keyLines } = fitRange(raw);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > lines.length) return null;
  if (end - start + 1 < 4 || end - start + 1 > MAX_LINES) return null;
  if (keyLines.length < 1) return null;
  if (!keyLines.every((line) => Number.isInteger(line) && line >= start && line <= end)) return null;
  const { title, label, question, answer, goodSummary, wrongSummary, wrongAnswer, otherWrong } = raw;
  const lengthsFit =
    withinLimit(title, WORDS.title) &&
    withinLimit(label, WORDS.label) &&
    withinLimit(question, WORDS.question) &&
    [answer, wrongAnswer, otherWrong].every((text) => withinLimit(text, WORDS.answer)) &&
    [goodSummary, wrongSummary].every((text) => withinLimit(text, WORDS.summary));
  if (/^(yes|no)\s*([,.;:]|$|because\b)/i.test(answer ?? "")) return null;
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
  // Both are on screen before and during the question.
  const answers = [answer, card.change?.newAnswer ?? null];
  const fileName = file.path.slice(file.path.lastIndexOf("/") + 1);
  if (givesAway(title, question, answers)) card.title = fileName;
  if (givesAway(label, question, answers)) card.label = `Part of ${fileName}`;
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
