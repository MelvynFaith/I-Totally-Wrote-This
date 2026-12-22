export type Sound =
  | "ping" | "right" | "wrong" | "caught" | "pass" | "fail"
  | "click" | "page" | "chirp" | "knock" | "tick" | "tickHigh" | "submit";

/** Notes as [start, length, from Hz, to Hz, wave], in seconds. Made in the browser, so there are no audio files. */
const NOTES: Record<Sound, [number, number, number, number, OscillatorType][]> = {
  ping: [[0, 0.12, 880, 880, "square"], [0.14, 0.3, 1175, 1175, "square"]],
  right: [[0, 0.09, 523, 523, "square"], [0.1, 0.18, 784, 784, "square"]],
  wrong: [[0, 0.28, 196, 98, "sawtooth"]],
  caught: [[0, 0.5, 130, 38, "sawtooth"], [0, 0.35, 90, 30, "square"], [0.55, 0.6, 98, 65, "square"]],
  pass: [[0, 0.1, 392, 392, "square"], [0.12, 0.1, 494, 494, "square"], [0.24, 0.3, 587, 587, "square"]],
  fail: [[0, 0.16, 392, 392, "triangle"], [0.18, 0.16, 330, 330, "triangle"], [0.36, 0.45, 262, 196, "triangle"]],
  click: [[0, 0.02, 1400, 1100, "triangle"]],
  page: [[0, 0.05, 700, 1600, "triangle"], [0.05, 0.05, 1200, 500, "triangle"]],
  chirp: [[0, 0.06, 660, 990, "square"], [0.07, 0.08, 990, 740, "square"]],
  knock: [[0, 0.06, 150, 70, "square"], [0.11, 0.07, 140, 65, "square"]],
  tick: [[0, 0.025, 1000, 1000, "square"]],
  tickHigh: [[0, 0.03, 1500, 1500, "square"]],
  submit: [[0, 0.11, 300, 1100, "triangle"]],
};
const VOLUME = 0.08;
/** The small everyday sounds sit well under the story ones. */
const SOFT: Partial<Record<Sound, number>> = {
  click: 0.025, page: 0.03, chirp: 0.03, knock: 0.06, tick: 0.02, tickHigh: 0.025, submit: 0.035,
};

let context: AudioContext | undefined;
let enabled = true;
let click: ReturnType<typeof setTimeout> | undefined;
const playing = new Set<OscillatorNode>();

/** Turning sound off also cuts whatever is playing. */
export function setSound(on: boolean): void {
  enabled = on;
  if (on) return;
  clearTimeout(click);
  for (const tone of playing) tone.stop();
  playing.clear();
}

/** A click waits a moment, so that any other sound caused by the same press replaces it. */
export function play(sound: Sound): void {
  clearTimeout(click);
  if (sound === "click") click = setTimeout(() => emit(sound), 40);
  else emit(sound);
}

/** Never throws: a browser without sound just stays silent. */
function emit(sound: Sound): void {
  // Before the first press the browser holds audio back. Dropping the sound stops it bursting out later.
  if (!enabled || navigator.userActivation?.hasBeenActive === false) return;
  try {
    context ??= new AudioContext();
    void context.resume();
    for (const [start, length, from, to, wave] of NOTES[sound]) {
      const at = context.currentTime + start;
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = wave;
      tone.frequency.setValueAtTime(from, at);
      tone.frequency.exponentialRampToValueAtTime(to, at + length);
      gain.gain.setValueAtTime(SOFT[sound] ?? VOLUME, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + length);
      tone.connect(gain).connect(context.destination);
      playing.add(tone);
      tone.onended = () => playing.delete(tone);
      tone.start(at);
      tone.stop(at + length);
    }
  } catch {
    // Nothing to do.
  }
}
