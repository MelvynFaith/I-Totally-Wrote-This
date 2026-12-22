import { WAITING_LINES } from "../../shared/lines.js";
import type { ProjectResponse } from "../../shared/types.js";

const LONG_FILE = 400;
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/**
 * What the lecturer says while the questions are made. Only counts and file names, never file contents,
 * and only about the files that were opened, because the rest of the repo was not read.
 */
export function roasts({ fileNames, files, readme }: Pick<ProjectResponse, "fileNames" | "files" | "readme">): string[] {
  const lines: string[] = [];
  const count = (pattern: RegExp) => files.reduce((sum, file) => sum + (file.text.match(pattern)?.length ?? 0), 0);

  const logs = count(/\bconsole\.log\(/g);
  if (logs > 0) lines.push(`${plural(logs, "console.log")} in the files I opened. Were you expecting someone?`);

  // Only generic names, so that a file named after a person is never mentioned.
  const names = fileNames.map((path) => path.slice(path.lastIndexOf("/") + 1));
  const second = names.find((name) => {
    const [, stem, end] = /^(utils?|helpers?|main|app|index|test|script|styles?)[-_]?2(\.\w+)$/i.exec(name) ?? [];
    return stem && !names.some((other) => other.toLowerCase() === (stem + end).toLowerCase());
  });
  if (second) lines.push(`${second}. What happened to the first one?`);

  const written = readme?.split("\n").filter((line) => line.trim()) ?? [];
  if (written.length === 1) lines.push("Your README is one line. Bold.");

  const todos = count(/\bTODO\b/g);
  if (todos > 0) lines.push(`${plural(todos, "TODO")} in the files I opened. Today would be good.`);

  const lengths = files.map((file) => file.text.trimEnd().split("\n").length);
  const longest = Math.max(...lengths);
  if (longest >= LONG_FILE) lines.push(`One file I opened has ${longest} lines. I hope you brought water.`);

  const silent = count(/\bcatch\s*(\([^)]*\))?\s*\{\s*\}/g);
  if (silent > 0) lines.push(`${plural(silent, "empty catch block")} in the files I opened. What you don't know can't hurt you.`);

  const total = lengths.reduce((sum, length) => sum + length, 0);
  lines.push(`I opened ${plural(files.length, "file")}, ${plural(total, "line")}. Point to one you remember writing.`);

  return [...lines, ...WAITING_LINES];
}
