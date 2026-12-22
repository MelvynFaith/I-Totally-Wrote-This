import type { Grade } from "../../shared/types.js";
import { disc, Pixels, sprite, type Block, type Ink } from "./pixels.js";

const inks: Record<string, Ink> = {
  k: "black",
  w: "cream",
  m: "mist",
  l: "lilac",
  g: "gold",
  G: "goldDark",
  r: "red",
  R: "redDark",
  t: "glow",
  T: "glowDark",
};

/** Rim, face, and a 16 by 14 picture for each grade. */
const BADGES: Record<Grade, { rim: Ink; edge: Ink; face: Ink; picture: string[] }> = {
  // Crown
  A: {
    rim: "gold",
    edge: "goldDark",
    face: "redDark",
    picture: [
      ".......ww.......",
      ".......gg.......",
      "ww....gggg....ww",
      "gg....gggg....gg",
      "ggg..gggggg..ggg",
      "gggg.gggggg.gggg",
      "gggggggggggggggg",
      "gggggggggggggggg",
      "ggttggggggggttgg",
      "ggttgggrrgggttgg",
      "gggggggrrggggggg",
      "GGGGGGGGGGGGGGGG",
      ".gggggggggggggg.",
      ".GGGGGGGGGGGGGG.",
    ],
  },
  // Star
  B: {
    rim: "mist",
    edge: "lilac",
    face: "glowDark",
    picture: [
      ".......ww.......",
      ".......ww.......",
      "......wwww......",
      "......wwww......",
      "wwwwwwwwwwwwwwww",
      ".wwwwwwwwwwwwmm.",
      "..wwwwwwwwwwmm..",
      "...wwwwwwwmmm...",
      "...wwwwwwwmmm...",
      "..wwwwwwwwwmmm..",
      "..wwwwwmmwwmmm..",
      ".wwwww....mmmmm.",
      ".www........mmm.",
      ".w............m.",
    ],
  },
  // Coffee
  C: {
    rim: "goldDark",
    edge: "wood",
    face: "plum",
    picture: [
      "....m....m......",
      "...m....m.......",
      "....m....m......",
      "................",
      ".wwwwwwwwwww....",
      ".wkkkkkkkkkmmmm.",
      ".wwwwwwwwwmm..m.",
      ".wwwwwwwwwmm..m.",
      ".wwwwwwwwwmm..m.",
      ".wwwwwwwwwmmmmm.",
      ".wwwwwwwwwmm....",
      "..wwwwwwwmm.....",
      "................",
      "mmmmmmmmmmmmm...",
    ],
  },
  // Laptop with a cracked screen
  D: {
    rim: "lilac",
    edge: "plum",
    face: "wallLit",
    picture: [
      ".mmmmmmmmmmmmmm.",
      ".mttttttttttkkm.",
      ".mtwwttttttkktm.",
      ".mtwttttkkkttkm.",
      ".mtttttkktttttm.",
      ".mttttkktttttTm.",
      ".mttkkttkttttTm.",
      ".mkkttttttttTTm.",
      ".mtkttttttTTTTm.",
      ".mmmmmmmmmmmmmm.",
      "................",
      "mmmmmmmmmmmmmmmm",
      "mllllllllllllllm",
      "mmmmmmmmmmmmmmmm",
    ],
  },
  // Clown nose with a tear
  E: {
    rim: "redDark",
    edge: "woodDark",
    face: "cream",
    picture: [
      ".kkk........kkk.",
      "k...k......k...k",
      "................",
      "......rrrr......",
      ".t...rrrrrr.....",
      ".t..rrwrrrrR....",
      "ttt.rrrrrrrR....",
      "ttt.rrrrrrRR....",
      ".t...rrrrRR.....",
      "......RRRR......",
      "................",
      "....kkkkkkkk....",
      "...k........k...",
      "..k..........k..",
    ],
  },
};

function draw(grade: Grade): Block[] {
  const { rim, edge, face, picture } = BADGES[grade];
  return [
    ...disc(edge, 16, 17, 15),
    ...disc(rim, 16, 15, 15),
    ...disc(face, 16, 15, 13),
    ...sprite(8, 8, inks, picture),
  ];
}

export const GradeBadge = ({ grade }: { grade: Grade }) => (
  <Pixels w={32} h={32} blocks={draw(grade)} label={`Grade ${grade}`} />
);
