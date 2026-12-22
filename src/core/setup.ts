import type { Card } from "../../shared/types.js";
import { rng, shuffle } from "./rng.js";

export const canPlay = (deck: Card[]) => deck.length >= 4 && deck.some((c) => c.change);

/** Four cards, at least one changeable, and a lie that leaves a changeable card free. */
export function setup(deck: Card[], seed: number): { cards: Card[]; wrongCard: string } {
  const rand = rng(seed, 1);
  const mixed = shuffle(deck, rand);
  const first = mixed.find((c) => c.change)!;
  const cards = shuffle([first, ...mixed.filter((c) => c !== first).slice(0, 3)], rand);
  const liable = cards.filter((c) => cards.some((other) => other !== c && other.change));
  return { cards, wrongCard: liable[Math.floor(rand() * liable.length)]!.id };
}
