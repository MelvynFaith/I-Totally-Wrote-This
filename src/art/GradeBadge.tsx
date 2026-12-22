import type { Grade } from "../../shared/types.js";

export function GradeBadge({ grade }: { grade: Grade }) {
  return <img src={new URL(`./assets/${grade}.png`, import.meta.url).href} alt="" />;
}
