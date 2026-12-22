import { personaOf } from "../shared/personas.js";
import type { Persona } from "../shared/types.js";

export type Mode = "chill" | "normal" | "thesis";

export interface Settings {
  mode: Mode;
  sound: boolean;
  persona: Persona;
}

export const MODES: Record<Mode, { name: string; line: string; seconds: number }> = {
  chill: { name: "Chill", line: "No timer.", seconds: 0 },
  normal: { name: "Normal", line: "60 seconds per answer.", seconds: 60 },
  thesis: { name: "Thesis defence", line: "30 seconds per answer, and no warning that one summary is wrong.", seconds: 30 },
};

const DEFAULTS: Settings = { mode: "normal", sound: true, persona: "dry" };
const KEY = "i-totally-wrote-this:settings";

/** Saved text can be missing, damaged or from another version. */
export function parseSettings(text: string | null): Settings {
  try {
    const raw = JSON.parse(text ?? "");
    return {
      mode: Object.hasOwn(MODES, raw.mode) ? (raw.mode as Mode) : DEFAULTS.mode,
      sound: typeof raw.sound === "boolean" ? raw.sound : DEFAULTS.sound,
      persona: personaOf(raw.persona),
    };
  } catch {
    return DEFAULTS;
  }
}

// Browsers can refuse storage, for example in private windows. The choice then lasts until the page closes.
export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Nothing to do.
  }
}

/** Reports the time left, calls onZero once, and returns a function that stops the clock. */
export function countdown(ms: number, onTick: (left: number) => void, onZero: () => void): () => void {
  const end = Date.now() + ms;
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => clearInterval(timer);
  timer = setInterval(() => {
    const left = Math.max(0, end - Date.now());
    onTick(left);
    if (left === 0) {
      stop();
      onZero();
    }
  }, 200);
  return stop;
}
