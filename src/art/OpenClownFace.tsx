import { disc, Pixels, slope, type Block } from "./pixels.js";

// A chat bot with a screen for a head, dressed as a clown.
const blocks: Block[] = [
  // Hair
  ...disc("redDark", 7, 20, 6, 7),
  ...disc("red", 7, 18, 5, 5),
  ...disc("redDark", 33, 20, 6, 7),
  ...disc("red", 33, 18, 5, 5),
  // Hat
  ...slope("gold", 3, 8, [19, 21], [14, 26]),
  ["goldDark", 14, 10, 12, 1],
  ["red", 18, 6, 2, 2],
  ["red", 21, 8, 2, 1],
  ["cream", 18, 0, 4, 3],
  // Head and screen
  ["lilac", 8, 11, 24, 24],
  ["lilac", 7, 12, 26, 22],
  ["mist", 8, 11, 24, 1],
  ["cream", 9, 13, 22, 20],
  ["mist", 9, 32, 22, 1],
  // Eyes, one of them winking
  ["glowDark", 12, 16, 5, 6],
  ["black", 13, 17, 3, 4],
  ["cream", 13, 17, 1, 2],
  ["black", 23, 19, 5, 1],
  ["black", 22, 20, 1, 1],
  ["black", 28, 20, 1, 1],
  ["black", 12, 14, 4, 1],
  ["black", 24, 15, 4, 1],
  // Cheeks, grin, nose
  ["skin", 10, 24, 3, 2],
  ["skin", 27, 24, 3, 2],
  ["redDark", 12, 25, 16, 2],
  ["redDark", 13, 27, 14, 2],
  ["redDark", 15, 29, 10, 1],
  ["cream", 14, 26, 12, 1],
  ...disc("red", 20, 22, 3),
  ["cream", 18, 20, 1, 1],
  // Bow tie
  ["glow", 11, 35, 3, 5],
  ["glow", 14, 36, 4, 3],
  ["glow", 22, 36, 4, 3],
  ["glow", 26, 35, 3, 5],
  ["glowDark", 11, 39, 3, 1],
  ["glowDark", 26, 39, 3, 1],
  ["gold", 18, 35, 4, 4],
];

export const OpenClownFace = () => <Pixels w={40} h={40} blocks={blocks} />;
