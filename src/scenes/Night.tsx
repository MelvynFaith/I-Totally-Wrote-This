import book from "../art/assets/read.png";
import ask from "../art/assets/ask.png";
import { useEffect, useRef, useState, type Dispatch } from "react";
import { ASK_COST, CHANGE_AT, NIGHT_MINUTES, READ_COST } from "../../shared/balance.js";
import { changedCode } from "../../shared/change.js";
import { changeMessage, CLOWN_WARNING } from "../../shared/lines.js";
import { BedroomNight } from "../art/BedroomNight.js";
import { OpenClownFace } from "../art/OpenClownFace.js";
import { fits, reads } from "../core/night.js";
import { opener } from "../core/opener.js";
import type { Event, RunState } from "../core/reducer.js";
import { CodeView } from "../ui/CodeView.js";

import "./Night.css";

/** Minute 0 is 1 AM. */
const clock = (minute: number) => `${1 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")} AM`;

export function Night({ state, dispatch, warn = true }: { state: RunState; dispatch: Dispatch<Event>; warn?: boolean }) {
  const { cards, changed, log, open, minute } = state;
  const left = NIGHT_MINUTES - minute;
  const [intent, setIntent] = useState<{ minute: number; cost: number }>();
  const preview = intent?.minute === minute ? intent.cost : 0;
  const showCost = (cost: number) => ({
    onMouseEnter: () => setIntent(left >= cost ? { minute, cost } : undefined),
    onMouseLeave: () => setIntent(undefined),
    onFocus: () => setIntent({ minute, cost }),
    onBlur: () => setIntent(undefined),
  });
  const card = (id: string) => cards.find((c) => c.id === id)!;
  const openCard = open && card(open.cardId);
  const code = useRef<HTMLElement>(null);

  // The 3 AM takeover. The night is left only for the demo, so this shows once per run.
  const takeover = useRef<HTMLDialogElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (changed && !seen && !takeover.current?.open) takeover.current?.showModal();
  }, [changed, seen]);

  const alert = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const last = log.at(-1);
  const cost = last?.action === "read" ? READ_COST : ASK_COST;
  const justSpent = last && last.minute + cost === minute;
  useEffect(() => {
    // The change takes priority even if reading a snippet triggered it.
    if (changed && changed.minute === minute) alert.current?.scrollIntoView({ block: "center" });
    else if (last?.action === "ask") latest.current?.scrollIntoView({ block: "nearest" });
    else if (open) code.current?.scrollIntoView({ block: "nearest" });
  }, [changed, minute, last, open]);

  const messages = log
    .map((entry, i) => ({ entry, i }))
    .filter(({ entry }) => entry.action === "ask")
    .map(({ entry, i }) => {
      const about = card(entry.cardId);
      return {
        key: `ask-${i}`,
        minute: entry.minute,
        about: about.title,
        text: `${opener(state.seed, about.id)} ${about.id === state.wrongCard ? about.wrongSummary : about.goodSummary}`,
      };
    });
  if (changed) {
    const title = card(changed.cardId).title;
    const at = messages.filter((m) => m.minute < changed.minute).length;
    messages.splice(at, 0, { key: "change", minute: changed.minute, about: title, text: changeMessage(title) });
  }

  const reply = last?.action === "ask" ? messages.find(m => m.key === `ask-${log.length - 1}`) : null;

  return (
    <main className="night" data-impact={changed && minute === changed.minute ? "change" : undefined}>
      {changed && !seen && (
        <dialog ref={takeover} className="takeover" aria-label="A message from OpenClown" onClose={() => setSeen(true)}>
          <div className="interruption">
            <BedroomNight hour={3} />
            <div className="dispatch">
              <h2 className="alarm" aria-label="3:00 AM">3<span>:</span>00 <small>AM</small></h2>
              <div className="clown-note">
                <div className="sender">
                  <OpenClownFace mood="Happy" />
                  <strong>OpenClown</strong>
                </div>
                <p className="first">hey! you looked tired so I fixed something in <strong>{card(changed.cardId).title}</strong> :)</p>
                <p className="second">no need to check it. trust me</p>
              </div>
              <button autoFocus onClick={() => takeover.current?.close()}>
                what did you do <span aria-hidden="true">→</span>
              </button>
              <p className="small">Only in the game. Your real repo is untouched.</p>
            </div>
          </div>
        </dialog>
      )}
      <header className="wake">
        <BedroomNight hour={minute >= NIGHT_MINUTES ? 5 : changed ? 3 : 1} />
        <div>
          <h1>{left ? "One night left" : "Demo time"}</h1>
          <p>The demo is at 9 AM. You can stay awake until 5. Time moves only when you act.</p>
          <strong>OpenClown wrote your code. {warn && CLOWN_WARNING}</strong>
        </div>
      </header>
      <div className="study-time" data-low={left <= READ_COST}>
        <div className="time-labels">
          <strong>{clock(minute)}</strong>
          <span key={minute} className={justSpent && !preview ? "spent" : undefined}>
            {preview ? `→ ${clock(minute + preview)}` : justSpent ? `−${cost} min` : "Awake until 5 AM"}
          </span>
          <span role="status">{left ? `${left} min left` : "Time’s up"}</span>
        </div>
        <div className="time-slots" role="meter" aria-label="Study time left" aria-valuemin={0}
          aria-valuemax={NIGHT_MINUTES} aria-valuenow={left} aria-valuetext={`${left} minutes`}>
          {Array.from({ length: NIGHT_MINUTES / ASK_COST }, (_, i) => {
            const end = (i + 1) * ASK_COST;
            const spent = justSpent && end > left && end <= left + cost;
            return <i key={i} className={end > left ? "empty" : end > left - preview ? "pending" : undefined}
              style={spent ? { animationDelay: `${(left + cost - end) / ASK_COST * 45}ms` } : undefined} />;
          })}
        </div>
      </div>
      {changed && (
        <div ref={alert} className="banner" role="alert">
          <OpenClownFace mood="Happy" />
          <div>
            <strong>3 AM · OpenClown changed your code</strong>
            <p>{changeMessage(card(changed.cardId).title)}</p>
            <span className="small">Only in the game. Your real repo is untouched.</span>
          </div>
        </div>
      )}

      <ul className="cards">
        {cards.map((c) => (
          <li key={c.id} className={open?.cardId === c.id ? "card open" : "card"}>
            <h2>
              {c.title} {changed?.cardId === c.id && <span className="stamp">CHANGED</span>}
            </h2>
            <p>{c.label}</p>
            <p className="small">Reads × {reads(state, c.id)} · Asked × {log.filter((e) => e.cardId === c.id && e.action === "ask").length}</p>
            <div className="row">
              <button {...showCost(READ_COST)} disabled={!fits(state, "read")} onClick={() => dispatch({ type: "READ", cardId: c.id })}>
                <img className="icon" src={book} alt="" /> Read the code <span>({READ_COST} min)</span>
              </button>
              <button
                {...showCost(ASK_COST)}
                className="quiet"
                disabled={!fits(state, "ask")}
                onClick={() => dispatch({ type: "ASK_CLOWN", cardId: c.id })}
              >
                <img className="icon" src={ask} alt="" /> Ask OpenClown <span>({ASK_COST} min)</span>
              </button>
            </div>
            {reply && last?.cardId === c.id && (
              <div className="message reply" ref={latest} key={reply.key} role="status">
                <OpenClownFace />
                <p className="speech">
                  <span className="small">OpenClown · {clock(reply.minute)}</span>
                  {reply.text}
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>

      {open && openCard && (
        <section ref={code} aria-label={`Code for ${openCard.title}`}>
          <h2>{openCard.title}</h2>
          <CodeView
            path={openCard.path}
            start={openCard.start}
            code={open.changed ? changedCode(openCard) : openCard.code}
            highlight={open.changed ? [openCard.change!.line] : []}
          />
          {open.changed && <p>The highlighted line is new since 3 AM.</p>}
          {!open.changed && changed?.cardId === openCard.id && (
            <p role="alert">OpenClown changed this after you read it. Read it again to see the new line.</p>
          )}
        </section>
      )}

      <details className="chat">
        <summary>OpenClown · Message history ({messages.length + 1})</summary>
        <div className="message">
          <OpenClownFace />
          <p className="speech">
            hey!! i built all of this, ask me anything. <strong>{warn && CLOWN_WARNING}</strong>
          </p>
        </div>
        {messages.map((m) => (
          <div key={m.key} className="message">
            <OpenClownFace mood={m.key === "change" ? "Happy" : "IdleClown"} />
            <p className="speech">
              <span className="small">
                {clock(m.minute)} · {m.about}
              </span>
              {m.text}
            </p>
          </div>
        ))}
      </details>

      <footer className="row">
        <button onClick={() => dispatch({ type: "GO_TO_DEMO" })}>Go to the demo</button>
        {minute < CHANGE_AT && <p className="small">Leaving now skips ahead to 3 AM first.</p>}
      </footer>
    </main>
  );
}
