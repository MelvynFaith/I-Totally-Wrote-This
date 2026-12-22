import { CLOWN_OPENERS } from "../../shared/lines.js";
import { rng } from "./rng.js";

/** How OpenClown starts its summary of a card. It is not told which summary is the lie, so an opener is never a clue. */
export function opener(seed: number, cardId: string): string {
  let salt = 30;
  for (const letter of cardId) salt = (Math.imul(salt, 31) + letter.charCodeAt(0)) | 0;
  return CLOWN_OPENERS[Math.floor(rng(seed, salt)() * CLOWN_OPENERS.length)]!;
}
