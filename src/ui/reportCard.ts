import { METER_MAX } from "../../shared/balance.js";
import { GRADE_NOTES } from "../../shared/lines.js";
import type { Finding } from "../../shared/types.js";
import { badges } from "../art/GradeBadge.js";
import { INK } from "../art/pixels.js";
import { OUTCOMES, outcome } from "../core/outcome.js";
import type { RunState } from "../core/reducer.js";
import { grade, tally, turnScore } from "../core/result.js";
import { splitLine, wroteShare } from "../core/share.js";
import { rounds } from "./Scorecard.js";

const W = 1200;
const H = 630;
const MONO = "'Defence Mono', ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace";
const TILE: Record<Finding, string> = {
  right: INK.glow, half: INK.gold, yesterday: INK.gold, clown: INK.red, wrong: INK.red, dodged: INK.red, gap: INK.mist,
};

/** Like the copied verdict, it holds scores only: no code, answers, project or player name. */
export function drawReportCard(state: RunState): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  const box = (colour: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  const text = (value: string, x: number, y: number, size: number, colour: string = INK.cream, maxWidth = W - x - 60) => {
    c.font = `bold ${size}px ${MONO}`;
    c.fillStyle = colour;
    c.fillText(value, x, y, maxWidth);
  };
  const letter = grade(state.turns);
  const { meter, caught } = tally(state.turns);
  const share = wroteShare(state.turns);
  const ending = outcome(state.turns);

  box(INK.gold, 0, 0, W, H);
  box(INK.wall, 12, 12, W - 24, H - 24);
  text("I TOTALLY WROTE THIS", 60, 88, 40, INK.gold);
  text("itotallywrotethis.app", 858, 86, 22, INK.mist);

  const pixel = 11;
  if (letter) for (const [ink, x, y, w, h] of badges[letter]) box(INK[ink], 60 + x * pixel, 140 + y * pixel, w * pixel, h * pixel);
  const left = letter ? 460 : 60;
  text(letter ? `GRADE ${letter}` : "UNGRADED", left, 215, 84);
  text(`“${GRADE_NOTES[letter ?? "ungraded"]}”`, left, 262, 22, INK.mist, 370);
  if (ending) text(OUTCOMES[ending].title, left, 318, 38, INK.glow);

  if (share !== null) {
    text("Lecturer's verdict:", 850, 140, 22, INK.mist);
    text("you wrote", 850, 168, 22, INK.mist);
    text(`${share}%`, 850, 240, 80, INK.gold, 190);
    // The font is still the one the number was drawn in.
    text("of this.", 860 + Math.min(190, c.measureText(`${share}%`).width), 240, 22, INK.mist);
    text(splitLine(share), 850, 270, 20, INK.mist);
  }

  rounds(state).forEach((turn, i) => {
    const kept = turn && !turn.disputed ? turn : null;
    const score = kept ? turnScore(kept).points : null;
    const x = left + i * 150;
    box(INK.black, x, 352, 130, 84);
    box(kept ? TILE[kept.finding] : INK.plum, x, 424, 130, 12);
    text(`Q${i + 1}`, x + 12, 382, 22, INK.mist);
    text(score === null ? "x" : score > 0 ? `+${score}` : `${score}`, x + 48, 412, 34);
  });

  text(`LARP METER ${meter}/${METER_MAX}`, 60, 535, 26, INK.mist);
  box(INK.black, 60, 550, 700, 28);
  box(meter >= 70 ? INK.red : meter >= 40 ? INK.gold : INK.glow, 60, 550, (700 * meter) / METER_MAX, 28);
  if (caught) {
    c.save();
    c.translate(930, 555);
    c.rotate(-0.07);
    box(INK.red, -110, -48, 220, 66);
    text("CAUGHT", -88, 0, 48, INK.cream, 176);
    c.restore();
  }
  return canvas;
}

export async function saveReportCard(state: RunState): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => drawReportCard(state).toBlob(resolve));
  if (!blob) throw new Error("no image");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "i-totally-wrote-this.png";
  link.click();
  // Some browsers read the file only after the click has returned.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
