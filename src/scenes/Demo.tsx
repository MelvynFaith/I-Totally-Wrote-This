import { Scorecard } from "../ui/Scorecard.js";
import { Fragment, useEffect, useRef, useState, type Dispatch } from "react";
import { FINDING_NAMES } from "../../shared/lines.js";
import { PERSONAS } from "../../shared/personas.js";
import { LecturerDesk } from "../art/LecturerDesk.js";
import { choices, currentCard, currentCode, isChanged, MAX_ANSWER, QUESTIONS } from "../core/demo.js";
import type { Event, RunState } from "../core/reducer.js";
import { remark } from "../core/remark.js";
import { tally } from "../core/result.js";
import { Burst } from "../ui/Burst.js";
import { Lecturer, Meter } from "../ui/bits.js";
import { CodeView } from "../ui/CodeView.js";
import "./Classroom.css";
import "./Demo.css";
import { countdown } from "../settings.js";
import { tick } from "../core/cue.js";
import { play } from "../sound.js";
import type { Card } from "../../shared/types.js";

/** The card's code with the overnight change shown on its own line. Only for the evidence step. */
function ChangedCode({ card, code, highlight }: { card: Card; code: string[]; highlight: number[] }) {
  const row = (number: number, line: string, marked: boolean) => (
    <span className={marked ? "line marked" : "line"}>
      <span className="number" aria-hidden="true">
        {number}
      </span>
      <code>{line}</code>
    </span>
  );
  return (
    <figure className="code">
      <figcaption>
        {card.path} · lines {card.start}–{card.end}
      </figcaption>
      <pre>
        {code.map((line, i) => {
          const number = card.start + i;
          if (number !== card.change!.line) return <Fragment key={i}>{row(number, line, highlight.includes(number))}</Fragment>;
          return (
            <span key={i} className="overnight">
              <span className="who">yours, 2:59 AM</span>
              <del>{row(number, card.code[i]!, false)}</del>
              <span className="who">OpenClown, 3:00 AM</span>
              <ins>{row(number, line, true)}</ins>
            </span>
          );
        })}
      </pre>
    </figure>
  );
}

interface Props {
  state: RunState;
  dispatch: Dispatch<Event>;
  onAnswer: (text: string) => void;
  /** Seconds per answer; 0 means no timer. */
  limit?: number;
  paused?: boolean;
}

export function Demo({ state, dispatch, onAnswer, limit = 0, paused = false }: Props) {
  const { step, draft, index, turns } = state;
  const card = currentCard(state);
  const lecturer = state.persona === "dry" ? undefined : PERSONAS[state.persona].name;
  const { meter, caught } = tally(turns);
  const [text, setText] = useState("");
  const stage = useRef<HTMLElement>(null);
  const typing = step === "ask" || step === "pressed";

  // Keeps keyboard and screen reader users at the new step.
  useEffect(() => {
    if (!typing) stage.current?.focus({ preventScroll: true });
    if (!typing || window.matchMedia("(min-width: 56rem)").matches) {
      stage.current?.closest("main")?.scrollIntoView();
    }
  }, [step, index, typing]);
  useEffect(() => {
    if (step === "pressed" || step === "evidence") setText("");
  }, [step, index]);

  // Runs only while an answer can be typed. A pause keeps the time; a new question or follow-up resets it.
  const [left, setLeft] = useState(limit * 1000);
  const remaining = useRef<number | null>(null);
  const timeUp = useRef(() => {});
  timeUp.current = () => (text.trim() ? onAnswer(text) : dispatch({ type: "DONT_KNOW" }));
  useEffect(() => {
    if (!typing) remaining.current = null;
    if (!typing || !limit || paused) return;
    remaining.current ??= limit * 1000;
    setLeft(remaining.current);
    return countdown(
      remaining.current,
      (ms) => {
        const sound = tick(remaining.current!, ms);
        if (sound) play(sound);
        remaining.current = ms;
        setLeft(ms);
      },
      () => timeUp.current(),
    );
  }, [typing, step, index, card.id, limit, paused]);

  // Three remarks while he waits for an answer. None of them costs anything.
  const [nudge, setNudge] = useState<string | null>(null);
  useEffect(() => setNudge(null), [step, index, card.id]);
  useEffect(() => {
    if (!typing) return;
    const back = () => {
      if (document.visibilityState === "visible") setNudge("Welcome back. What did the AI say?");
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [typing]);
  useEffect(() => {
    if (!typing || text || paused) return;
    const idle = setTimeout(
      () => setNudge(`Take your time. It's only ${state.project?.sample ? "the whole grade" : "your own code"}.`),
      20_000,
    );
    return () => clearTimeout(idle);
  }, [typing, step, index, card.id, text, paused]);

  const turn = turns.at(-1);
  // Never use the pending judgement to choose a portrait.
  const finding = step === "evidence" ? turn?.finding : undefined;
  const before = tally(turns.slice(0, -1));
  const justCaught = !!finding && caught && !before.caught;
  const mood = (() => {
    if (!finding) return "Idle";
    if (justCaught) return "Objection";
    if (finding === "right") return "Smirk";
    if (finding === "dodged" || finding === "yesterday") return "Frustrated";
    if (finding === "wrong" || finding === "clown") return turn?.confidence === "sure" ? "Angry" : "Sus";
    return "Idle";
  })();
  const delta = meter - before.meter;
  const impact = !finding ? undefined : justCaught ? "caught" : delta > 0 ? "miss" : finding === "right" ? "win" : undefined;
  const aside = step === "evidence" ? remark(state) : null;
  const disputes = turns.filter((t) => t.disputed).length;
  const send = () => text.trim() && onAnswer(text);
  const dontKnow = (
    <button className="quiet" onClick={() => dispatch({ type: "DONT_KNOW" })}>
      I don't know
    </button>
  );

  return (
    <main className="demo classroom" data-impact={impact} data-step={step}>
      <header>
        <div className="progress">
          <p>Question {index + 1} of {QUESTIONS}</p>
          <Scorecard state={state} />
        </div>
        {step !== "evidence" ? <Meter value={meter} caught={caught} /> : (
          <div className="swing">
            <Meter value={meter} from={before.meter} caught={caught} />
            <strong>{delta === 0 ? "no change" : `${delta > 0 ? "+" : ""}${delta}`}</strong>
          </div>
        )}
      </header>

      <div className="desk">
        {impact && <Burst />}
        <LecturerDesk mood={mood} />
      </div>

      <section ref={stage} tabIndex={-1} aria-live="polite" onKeyDown={event => {
        if (paused || step !== "choices" || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        const choice = choices(state)[Number(event.key) - 1];
        if (choice) dispatch({ type: "CHOOSE", choice });
      }}>
        {step !== "evidence" && <Lecturer name={lecturer}>
          <p className="small">
            {card.title}: {card.label}
            {isChanged(state, card) && <span className="stamp">CHANGED</span>}
          </p>
          <p>{card.question}</p>
          {step === "pressed" && <p>{draft.press}</p>}
          {typing && nudge && <p className="nudge">{nudge}</p>}
        </Lecturer>}
        {typing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            {step === "pressed" && <p className="small">You said: “{draft.answers[0]}”</p>}
            {limit > 0 && (
              <div className="countdown" data-low={left <= 10_000} role="timer" aria-live="off">
                <span>{Math.ceil(left / 1000)}s</span>
                <div>
                  <div style={{ width: `${left / (limit * 10)}%` }} />
                </div>
              </div>
            )}
            <div className="answer-label">
              <label htmlFor="answer">Your answer, in your own words</label>
              <span>{text.length}/{MAX_ANSWER}</span>
            </div>
            <textarea
              id="answer"
              key={`${index}-${step}-${card.id}`}
              autoFocus
              rows={3}
              maxLength={MAX_ANSWER}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPaste={() => setNudge("You typed that very fast.")}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <div className="row">
              <button type="submit" disabled={!text.trim()}>
                Answer
              </button>
              <button type="button" className="quiet" onClick={() => dispatch({ type: "DONT_KNOW" })}>
                I don't know
              </button>
            </div>
          </form>
        )}

        {step === "reading" && <p>He reads your answer…</p>}

        {step === "choices" && (
          <div className="choices">
            <p>Pick the answer you would give.</p>
            {choices(state).map((choice, i) => (
              <button key={choice} className="quiet" onClick={() => dispatch({ type: "CHOOSE", choice })}>
                <kbd aria-hidden="true">{i + 1}</kbd>
                {choice}
              </button>
            ))}
            {dontKnow}
          </div>
        )}

        {step === "gamble" && draft.pending && (
          <div className="gamble slam">
            <p className="small">What you are saying</p>
            <blockquote>{draft.pending.claim}</blockquote>
            <p className="stakes">How sure are you? “I’m sure” earns more for a right answer and risks a bigger LARP jump for a bluff.</p>
            <div className="row">
              <button onClick={() => dispatch({ type: "SURE" })}>I'm sure</button>
              <button onClick={() => dispatch({ type: "THINK_SO" })}>I think so</button>
              {!draft.corrected && (
                <button className="quiet" onClick={() => dispatch({ type: "CORRECT" })}>
                  That's not what I said
                </button>
              )}
            </div>
          </div>
        )}

        {step === "evidence" && turn && (
          <div className={`verdict ${turn.finding}`}>
            <div className="decision">
              <h2 className="finding slam">{FINDING_NAMES[turn.finding]}</h2>
              <Lecturer name={lecturer}>
                <p>{turn.reply}</p>
                {aside && <p>{aside}</p>}
              </Lecturer>
            </div>
            <div className="evidence">
              <div className="said slam">
                <p className="small">You said</p>
                {turn.answers.map((said, i) => (
                  <blockquote key={i}>{said}</blockquote>
                ))}
              </div>
              <div className="real slam">
                <p className="small">Your code says</p>
                {isChanged(state, card) ? (
                  <ChangedCode card={card} code={currentCode(state, card)} highlight={turn.lines} />
                ) : (
                  <CodeView path={card.path} start={card.start} code={currentCode(state, card)} highlight={turn.lines} />
                )}
              </div>
            </div>
            <div className="row">
              <button onClick={() => dispatch({ type: "NEXT" })}>
                {index + 1 < QUESTIONS ? "Next question" : "See your result"}
              </button>
              <button className="quiet" onClick={() => dispatch({ type: "DISPUTE" })}>
                That's wrong
              </button>
            </div>
            <p className="small">
              {disputes === 0
                ? "“That's wrong” strikes this question out, and he asks another one."
                : "A second “That's wrong” leaves the run without a grade."}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
