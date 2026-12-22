import { Portrait } from "./Portrait.js";

type Mood = "Idle" | "Angry" | "Frustrated" | "Sus" | "Smirk" | "Objection";

export function LecturerDesk({ mood = "Idle" }: { mood?: Mood }) {
  return <Portrait pose={mood} />;
}
