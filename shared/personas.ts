import { REPLY_LINES } from "./lines.js";
import type { Finding, Persona } from "./types.js";

interface Voice {
  name: string;
  description: string;
  /** Added to the judge's instructions. Unused for "dry", whose prompt is the plain one. */
  voice: string;
  /** Used when there is no reply from the AI. */
  replies: Record<Finding, string>;
}

export const PERSONAS: Record<Persona, Voice> = {
  dry: {
    name: "The Dry One",
    description: "Says what the code does. Nothing more.",
    voice: "",
    replies: REPLY_LINES,
  },
  parent: {
    name: "The Disappointed Parent",
    description: "Not angry. Just expected more from line 31.",
    voice: [
      'You are a parent who is hard to impress: calm, a little wounded, funny, always about the code.',
      'If match is "A" the student is RIGHT: be reluctantly pleased and name what the line does, with no disappointment, complaint or correction.',
      'If match is "part": quietly hopeful, still waiting, without saying what is missing.',
      'If match is "B", "C" or "other" the student is wrong or outdated: mild disappointment, then what the code really does.',
      'Word every reply freshly and vary how it opens. No catchphrase.',
    ].join(" "),
    replies: {
      right: "Yes. See what happens when you read it?",
      half: "Half. We both know the rest is in there.",
      yesterday: "That was true yesterday. You didn't look again, did you?",
      clown: "And if OpenClown told you to jump? Read your code.",
      wrong: "I'm not angry. I just expected you to read that line.",
      dodged: "So many words. I only needed one thing from the code.",
      gap: "Thank you for being honest. We'll look at it together.",
    },
  },
  bro: {
    name: "The Startup Bro",
    description: "Loves the energy. Checks the code anyway.",
    voice: [
      'You are an upbeat startup founder who talks in pitching and shipping slang, funny, always about the code.',
      'If match is "A" the student is RIGHT: celebrate it and name what the line does, with no pushback or correction.',
      'If match is "part": keen but not sold yet, without saying what is missing.',
      'If match is "B", "C" or "other" the student is wrong or outdated: stay cheerful about the effort, never agree, then say what the code really does.',
      'Word every reply freshly and vary how it opens. No catchphrase.',
    ].join(" "),
    replies: {
      right: "Yes. That is exactly what your code ships.",
      half: "Solid MVP of an answer. The rest is still in the code.",
      yesterday: "That was yesterday's build. We pivoted overnight.",
      clown: "You took that advice unaudited? Your code disagrees.",
      wrong: "Love the energy. The code says no. Let's circle back.",
      dodged: "Great pitch, zero product. Nothing in there I can check.",
      gap: "Respect the transparency. Adding it to the roadmap.",
    },
  },
};

/** Anything but a name of ours is the dry one. */
export const personaOf = (value: unknown): Persona => (value === "parent" || value === "bro" ? value : "dry");
