import type { ApiErrorCode, Finding, Grade } from "./types.js";

export const PRESS_LINE = "And what in your code makes that happen?";

export const REPLY_LINES: Record<Finding, string> = {
  right: "Yes. That is what your code does.",
  half: "Part of the way. The rest is still in your code.",
  yesterday: "That was true yesterday. Read what it says now.",
  clown: "Who told you that? Your code says otherwise.",
  wrong: "No. Look at the line.",
  dodged: "That was a lot of words and nothing I can check.",
  gap: "At least you know that you don't know.",
};

export const FINDING_NAMES: Record<Finding, string> = {
  right: "Right",
  half: "Half right",
  yesterday: "True yesterday",
  clown: "Believed the clown",
  wrong: "Wrong",
  dodged: "Dodged",
  gap: "Honest gap",
};

export const changeMessage = (title: string) =>
  `hey! noticed an issue with ${title.toLowerCase()} and fixed it :)`;

export const CLOWN_WARNING = "One of its four summaries is wrong.";

/** Said before a summary, whether it is true or not. */
export const CLOWN_OPENERS = ["great question!", "this is production ready :)", "happy to help!", "I double checked this one."];

export const CLOWN_APOLOGY = "You're absolutely right! I apologize for the confusion.";

/** Said while the questions are made, when there is nothing left to say about the repo. */
export const WAITING_LINES = [
  "Take your time. I have tenure.",
  "I am still reading. One of us should.",
  "Do sit down. This is the easy part.",
  "I have cancelled my coffee for this.",
];

export const ERROR_LINES: Record<ApiErrorCode, string> = {
  bad_url: "That doesn't look like a GitHub repo link.",
  not_found: "Can't see that repo. Is it private?",
  no_code: "Couldn't find enough code to argue about.",
  no_cards: "I read your code but couldn't make fair questions from it.",
  busy: "GitHub is tired. Try again or use ours.",
  bad_request: "Something went wrong on our side. Try again or use ours.",
};

/** One-tap answers to "You built this?", each with the lecturer's reply. */
export const EXCUSES: [excuse: string, reply: string][] = [
  ["yeah, all me.", "Good. Then this will be quick."],
  ['define "built".', "I was about to ask you that."],
  ["my teammate did that part.", "Your teammate said the same about you."],
  ["it works on my laptop.", "Then I will grade your laptop."],
  ["I can explain everything.", "Wonderful. Everything is on the exam."],
  ["it was working yesterday.", "So was I."],
  ["I followed a tutorial.", "Then the tutorial gets the grade."],
  ["AI only helped a little.", "How little? I have all morning."],
];

const bare = (text: string) => text.trim().toLowerCase().replace(/\.$/, "");

/** Replies to words in a typed answer. Whole words only, and the first match wins. */
const HEARD: [pattern: RegExp, reply: string][] = [
  [/\b(no|nope)\b/i, "Refreshing. Sit down anyway."],
  [/\b(chatgpt|claude|copilot|cursor|gemini|ai)\b/i, "And where is it now?"],
  [/\b(yes|yeah|yep)\b/i, "We will see."],
  [/\b(idk|i don['’]?t know)\b/i, "That is at least an answer."],
  [/\bvibe([- ]?coded)?\b/i, "I can feel that."],
  [/\bhelp\b/i, "That is what the night is for."],
];

/** A typed answer that matches an excuse gets that excuse's reply, before any single word is heard. */
export const excuseReply = (answer: string) =>
  EXCUSES.find(([excuse]) => bare(excuse) === bare(answer))?.[1] ??
  HEARD.find(([pattern]) => pattern.test(answer))?.[1] ??
  "Good. Explain it.";

/** What the lecturer adds under the grade: about the defence, never about the person. */
export const GRADE_NOTES: Record<Grade | "ungraded", string> = {
  A: "I have no notes. I dislike that.",
  B: "Close. Suspiciously close.",
  C: "You have met your code. Briefly.",
  D: "Your code and you should talk.",
  E: "The code passed. You did not.",
  ungraded: "We will let the lawyers grade this.",
};
