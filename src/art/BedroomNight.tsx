import early from "./assets/room0.webp";
import late from "./assets/room1.webp";
import dawn from "./assets/room2.webp";

export function BedroomNight({ hour = 3 }: { hour?: 1 | 3 | 5 }) {
  return <img className="room" src={hour === 1 ? early : hour === 3 ? late : dawn} alt="" width="1536" height="864" />;
}
