import { Pixels, type Block } from "./pixels.js";

// Each number describes one five-pixel row of the title lettering.
const letters: Record<string, number[]> = {
  I: [31,4,4,4,4,4,31], T: [31,4,4,4,4,4,4], O: [14,17,17,17,17,17,14],
  A: [14,17,17,31,17,17,17], L: [16,16,16,16,16,16,31], Y: [17,17,10,4,4,4,4],
  W: [17,17,17,21,21,21,10], R: [30,17,17,30,20,18,17], E: [31,16,16,30,16,16,31],
  H: [17,17,17,31,17,17,17], S: [15,16,16,14,1,1,30],
};

const blocks: Block[] = [];
for (const [line, text] of ["I TOTALLY", "WROTE THIS"].entries()) {
  for (const [index, char] of [...text].entries()) {
    letters[char]?.forEach((row, y) => {
      for (let x = 0; x < 5; x++) {
        if (row & (16 >> x)) blocks.push([line ? "gold" : "cream", (line ? 0 : 3) + 6 * index + x, line * 10 + y, 1, 1]);
      }
    });
  }
}

export function TitleArt() {
  return <h1 aria-label="I Totally Wrote This"><Pixels w={59} h={17} blocks={blocks} /></h1>;
}
