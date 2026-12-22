// Decides which repo files are read. Paths and sizes come from GitHub's file tree.

export interface TreeFile {
  path: string;
  size: number;
}

const MAX_FILES = 10;
const MAX_TOTAL = 60_000;
/** With fewer files than this outside examples/, examples are read too. */
const ENOUGH_FILES = 4;

const SOURCE = /\.(js|jsx|ts|tsx|mjs|py|java|go|rb|php|cs|dart|kt|rs|vue|svelte|c|cpp|sql)$/i;
const SKIP_FOLDER =
  /(^|\/)(\.[^/]+|node_modules|bower_components|site-packages|venv|env|__pycache__|dist|build|out|target|vendor|pods|coverage|generated|docs?|tests?|__tests__|spec|e2e|mocks?|fixtures?|migrations?|scripts|config)\//i;
const SKIP_NAME =
  /(^\.env|^test_|_test\.|\.test\.|\.spec\.|Tests?\.(java|kt|cs)$|\.min\.|\.config\.|^config\.|^settings\.|\.g\.dart$|\.freezed\.dart$|\.d\.ts$|\.generated\.|mock)/i;
const SECRET_NAME = /secret|credential|passwd|api[-_]?key|private[-_]?key/i;
const EXAMPLE = /(^|\/)examples?\//i;
const BEHAVIOUR =
  /service|route|api|controller|cart|checkout|order|auth|pay|price|fee|bid|escrow|wallet|grade|score|submission|util|rule|limit|schedule|status|sandbox|domain|handler/gi;

const KEY_VALUES = [
  /(api[_-]?key|secret|token|passw(or)?d|private[_-]?key)\w*["']?\]?\s*(:\s*\w+\s*)?[:=]>?\s*["'`][\w\-+/=.]{16,}["'`]/i,
  // Shorter passwords count once they contain a digit, which wording such as "password" does not.
  /(passw(or)?d|pwd)\w*["']?\]?\s*(:\s*\w+\s*)?[:=]=?>?\s*["'`](?=[^\s"'`]*\d)[^\s"'`|]{6,}["'`]/i,
  /define\(\s*["']\w*(KEY|SECRET|TOKEN|PASS)\w*["']\s*,\s*["'][^\s"']{6,}["']/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY/,
  /\b(AKIA[0-9A-Z]{16}|gh[pousr]_\w{30,}|github_pat_\w{30,}|AIza[\w-]{30,}|xox[abprs]-[\w-]{10,}|nvapi-[\w-]{20,}|sk[-_][\w-]{20,})/,
  /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}/,
  /\w+:\/\/[^\s:/"'`${]+:[^\s@/"'`${]+@/,
];

export const hasKeyLikeValue = (text: string) => KEY_VALUES.some((pattern) => pattern.test(text));

export function isReadable({ path, size }: TreeFile): boolean {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return (
    SOURCE.test(name) &&
    size >= 300 &&
    size <= 40_000 &&
    !SKIP_FOLDER.test(path) &&
    !SKIP_NAME.test(name) &&
    !SECRET_NAME.test(path)
  );
}

function score({ path, size }: TreeFile): number {
  const words = new Set(path.toLowerCase().match(BEHAVIOUR));
  return 2 * words.size + (size >= 1_500 && size <= 12_000 ? 1 : 0) - (EXAMPLE.test(path) ? 100 : 0);
}

const folderOf = (path: string) => path.slice(0, path.lastIndexOf("/") + 1);

/** Best files first. Every file already taken from a folder makes its neighbours less attractive. */
export function pickFiles<T extends TreeFile>(tree: T[]): T[] {
  const readable = tree.filter(isReadable);
  const main = readable.filter((file) => !EXAMPLE.test(file.path));
  const left = (main.length >= ENOUGH_FILES ? main : readable).map((file) => ({ file, score: score(file) }));
  const taken: T[] = [];
  let total = 0;
  while (left.length > 0 && taken.length < MAX_FILES) {
    const value = (c: (typeof left)[number]) =>
      c.score - 2 * taken.filter((t) => folderOf(t.path) === folderOf(c.file.path)).length;
    left.sort((a, b) => value(b) - value(a) || (a.file.path < b.file.path ? -1 : 1));
    const { file } = left.shift()!;
    if (total + file.size > MAX_TOTAL) continue;
    taken.push(file);
    total += file.size;
  }
  return taken;
}
