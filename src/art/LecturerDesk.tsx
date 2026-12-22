import { disc, Pixels, slope, type Block } from "./pixels.js";

const blocks: Block[] = [
  ["night", 0, 0, 160, 90],
  // One harsh light
  ...slope("wall", 13, 53, [66, 94], [10, 150]),
  ...slope("wallLit", 13, 53, [70, 90], [32, 128]),
  ["plum", 79, 0, 2, 6],
  ...slope("lilac", 6, 6, [76, 84], [67, 93]),
  ["gold", 67, 12, 26, 1],
  ["cream", 74, 13, 12, 2],
  // Jacket, shirt and tie
  ...slope("plum", 48, 6, [66, 94], [55, 105]),
  ["plum", 54, 54, 52, 13],
  ["lilac", 56, 54, 10, 1],
  ["lilac", 94, 54, 10, 1],
  ["night", 64, 58, 1, 9],
  ["night", 95, 58, 1, 9],
  ...slope("cream", 47, 17, [72, 88], [79, 81]),
  ["red", 78, 50, 4, 3],
  ["redDark", 79, 53, 2, 12],
  // Head
  ["skinDark", 75, 43, 10, 6],
  ["skinDark", 67, 31, 2, 6],
  ["skinDark", 91, 31, 2, 6],
  ...disc("skin", 80, 33, 11, 13),
  ["skinDark", 72, 41, 16, 1],
  ...slope("skinDark", 42, 4, [72, 88], [76, 84]),
  ["cream", 76, 21, 7, 1],
  // Hair only at the sides
  ["mist", 68, 24, 3, 9],
  ["mist", 89, 24, 3, 9],
  ["mist", 70, 22, 3, 4],
  ["mist", 87, 22, 3, 4],
  // Flat brows, glasses, unimpressed mouth
  ["lilac", 72, 28, 7, 1],
  ["lilac", 81, 28, 7, 1],
  ["black", 71, 30, 8, 6],
  ["black", 81, 30, 8, 6],
  ["black", 79, 32, 2, 1],
  ["cream", 72, 31, 6, 4],
  ["cream", 82, 31, 6, 4],
  ["skin", 72, 31, 6, 1],
  ["skin", 82, 31, 6, 1],
  ["black", 75, 32, 2, 2],
  ["black", 83, 32, 2, 2],
  ["skinDark", 79, 35, 2, 3],
  ["skinDark", 78, 37, 4, 1],
  ["black", 76, 41, 8, 1],
  // Desk
  ["wood", 6, 66, 148, 4],
  ["goldDark", 34, 66, 92, 1],
  ["woodDark", 10, 70, 140, 20],
  ["black", 10, 70, 140, 1],
  ["wood", 18, 75, 124, 1],
  // Folded hands
  ["plum", 58, 61, 14, 5],
  ["plum", 88, 61, 14, 5],
  ["cream", 71, 61, 2, 5],
  ["cream", 87, 61, 2, 5],
  ["skin", 73, 61, 14, 5],
  ["skinDark", 79, 62, 1, 4],
  ["skinDark", 75, 65, 10, 1],
  // Printed code and a red pen
  ["mist", 108, 64, 22, 2],
  ["cream", 110, 62, 20, 2],
  ["cream", 108, 60, 20, 2],
  ["red", 112, 59, 11, 1],
  ["black", 123, 59, 2, 1],
  // Coffee
  ["mist", 36, 58, 8, 8],
  ["cream", 36, 58, 2, 8],
  ["mist", 44, 60, 3, 1],
  ["mist", 46, 60, 1, 4],
  ["mist", 44, 63, 3, 1],
  ["woodDark", 37, 58, 6, 1],
];

export const LecturerDesk = () => <Pixels w={160} h={90} blocks={blocks} />;
