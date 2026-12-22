import type { ApiErrorCode, Finding } from "./types.js";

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

export const ERROR_LINES: Record<ApiErrorCode, string> = {
  bad_url: "That doesn't look like a GitHub repo link.",
  not_found: "Can't see that repo. Is it private?",
  no_code: "Couldn't find enough code to argue about.",
  no_cards: "I read your code but couldn't make fair questions from it.",
  busy: "GitHub is tired. Try again or use ours.",
  bad_request: "Something went wrong on our side. Try again or use ours.",
};
