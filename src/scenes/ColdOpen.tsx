import { useEffect, useState, type Dispatch } from "react";
import { ERROR_LINES, EXCUSES, excuseReply } from "../../shared/lines.js";
import { PERSONAS } from "../../shared/personas.js";
import { LecturerDesk } from "../art/LecturerDesk.js";
import type { Event, RunState } from "../core/reducer.js";
import { rng, shuffle } from "../core/rng.js";
import { Lecturer } from "../ui/bits.js";
import "./Classroom.css";
import "./ColdOpen.css";

const ROAST_SECONDS = 8;

interface Props {
  state: RunState;
  /** What the lecturer says about the repo while the questions are made. */
  roasts: string[];
  dispatch: Dispatch<Event>;
  onSample: () => void;
  onBack: () => void;
}

export function ColdOpen({ state, roasts, dispatch, onSample, onBack }: Props) {
  const { project, coldAnswer, cards, loadError, fileNames } = state;
  const [text, setText] = useState("");
  const [seconds, setSeconds] = useState(0);
  const waiting = !cards.length && !loadError;
  // Seeded, so the four stay put while the player reads them.
  const excuses = shuffle(EXCUSES, rng(state.seed, 20)).slice(0, 4);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [waiting]);

  const lecturer = state.persona === "dry" ? undefined : PERSONAS[state.persona].name;
  return (
    <main className="cold classroom">
      <div className="desk">
        <LecturerDesk />
      </div>
      <section>
        <Lecturer name={lecturer}>
          {loadError ? (
            <p role="alert">{ERROR_LINES[loadError]}</p>
          ) : project ? (
            <>
              <p>So. <em>{project.name}</em>. You built this?</p>
              {coldAnswer !== null && <p>{excuseReply(coldAnswer)}</p>}
            </>
          ) : (
            <p>Opening your repo…</p>
          )}
        </Lecturer>

        {loadError ? (
          <div className="row">
            <button onClick={onSample}>Defend ours</button>
            <button className="quiet" onClick={onBack}>Try another link</button>
          </div>
        ) : project && coldAnswer === null ? (
          <form onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) dispatch({ type: "COLD_ANSWER", text });
          }}>
            <label htmlFor="cold">Your answer</label>
            <div className="opening-input">
              <input id="cold" autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={80} required />
              <button type="submit" disabled={!text.trim()}>Say it</button>
            </div>
            <p className="small">Or pick a quick reply</p>
            <div className="excuses">
              {excuses.map(([excuse]) => (
                <button key={excuse} type="button" className="quiet" onClick={() => dispatch({ type: "COLD_ANSWER", text: excuse })}>
                  {excuse}
                </button>
              ))}
            </div>
          </form>
        ) : coldAnswer !== null && cards.length > 0 && (
          <div className="night-before">
            <p>He waits.</p>
            <h1>THE NIGHT BEFORE.</h1>
            <button autoFocus onClick={() => dispatch({ type: "START_NIGHT" })}>
              Open your laptop
            </button>
          </div>
        )}

        {waiting && (
          <section aria-label="Reading your code">
            <p>
              Making questions from your code. This usually takes about 45 seconds. <strong>{seconds}s</strong>
            </p>
            {project && roasts.length > 0 && (
              <Lecturer name={lecturer}>
                <p>{roasts[Math.floor(seconds / ROAST_SECONDS) % roasts.length]}</p>
              </Lecturer>
            )}
            <ul className="files" aria-hidden="true">
              {fileNames.length > 0 &&
                Array.from({ length: Math.min(6, fileNames.length) }, (_, i) => {
                  const at = (seconds + i) % fileNames.length;
                  return <li key={at}>{fileNames[at]}</li>;
                })}
            </ul>
            {seconds >= 60 && <p role="alert">This is taking too long. Ours is ready now.</p>}
            {seconds >= 20 && <button onClick={onSample}>Play ours while you wait</button>}
          </section>
        )}
      </section>
    </main>
  );
}
