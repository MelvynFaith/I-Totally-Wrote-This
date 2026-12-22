export type Sound = "ping" | "right" | "wrong" | "caught" | "grade";

/** Notes as [start, length, from Hz, to Hz, wave], in seconds. Made in the browser, so there are no audio files. */
const NOTES: Record<Sound, [number, number, number, number, OscillatorType][]> = {
  ping: [[0, 0.12, 880, 880, "square"], [0.14, 0.3, 1175, 1175, "square"]],
  right: [[0, 0.09, 523, 523, "square"], [0.1, 0.18, 784, 784, "square"]],
  wrong: [[0, 0.28, 196, 98, "sawtooth"]],
  caught: [[0, 0.5, 130, 38, "sawtooth"], [0, 0.35, 90, 30, "square"], [0.55, 0.6, 98, 65, "square"]],
  grade: [[0, 0.1, 392, 392, "square"], [0.12, 0.1, 494, 494, "square"], [0.24, 0.3, 587, 587, "square"]],
};
const VOLUME = 0.08;

let context: AudioContext | undefined;

/** Never throws: a browser without sound just stays silent. */
export function play(sound: Sound): void {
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
      gain.gain.setValueAtTime(VOLUME, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + length);
      tone.connect(gain).connect(context.destination);
      tone.start(at);
      tone.stop(at + length);
    }
  } catch {
    // Nothing to do.
  }
}
