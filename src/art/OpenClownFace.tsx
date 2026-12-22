import { Portrait } from "./Portrait.js";

export function OpenClownFace({ mood = "IdleClown" }: { mood?: "IdleClown" | "Happy" | "NervousClown" }) {
  return <span className="clown"><Portrait pose={mood} /></span>;
}
