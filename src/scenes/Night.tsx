import book from "../art/assets/read.png";
import ask from "../art/assets/ask.png";
import { useEffect, useRef, type Dispatch } from "react";
import { ASK_COST, CHANGE_AT, NIGHT_MINUTES, READ_COST } from "../../shared/balance.js";
import { changedCode } from "../../shared/change.js";
import { changeMessage, CLOWN_WARNING } from "../../shared/lines.js";
import { BedroomNight } from "../art/BedroomNight.js";
import { OpenClownFace } from "../art/OpenClownFace.js";
import { fits, reads } from "../core/night.js";
import type { Event, RunState } from "../core/reducer.js";
import { CodeView } from "../ui/CodeView.js";

/** Minute 0 is 1 AM. */
const clock = (minute: number) => `${1 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")} AM`;

export function Night({ state, dispatch }: { state: RunState; dispatch: Dispatch<Event> }) {
  const { cards, changed, log, open, minute } = state;
  const card = (id: string) => cards.find((c) => c.id === id)!;
  const openCard = open && card(open.cardId);
  const code = useRef<HTMLElement>(null);

  const alert = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const last = log.at(-1);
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
        text: about.id === state.wrongCard ? about.wrongSummary : about.goodSummary,
      };
    });
  if (changed) {
    const title = card(changed.cardId).title;
    const at = messages.filter((m) => m.minute < changed.minute).length;
    messages.splice(at, 0, { key: "change", minute: changed.minute, about: title, text: changeMessage(title) });
  }

  return (
    <main className="night" data-impact={changed && minute === changed.minute ? "change" : undefined}>
      <header className="wake">
        <BedroomNight hour={minute >= NIGHT_MINUTES ? 5 : changed ? 3 : 1} />
        <div>
          <h1>{clock(minute)}</h1>
          <p>The demo is at 5 AM. Time moves only when you act.</p>
          <progress aria-label="Study time left" value={NIGHT_MINUTES - minute} max={NIGHT_MINUTES} />
          <strong>{NIGHT_MINUTES - minute} min left</strong>
        </div>
      </header>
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
            <p className="small">Read {reads(state, c.id)} times</p>
            <div className="row">
              <button disabled={!fits(state, "read")} onClick={() => dispatch({ type: "READ", cardId: c.id })}>
                <img className="icon" src={book} alt="" /> Read the code ({READ_COST} min)
              </button>
              <button
                className="quiet"
                disabled={!fits(state, "ask")}
                onClick={() => dispatch({ type: "ASK_CLOWN", cardId: c.id })}
              >
                <img className="icon" src={ask} alt="" /> Ask OpenClown ({ASK_COST} min)
              </button>
            </div>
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

      <section className="chat" aria-label="Messages from OpenClown" aria-live="polite">
        <h2>OpenClown</h2>
        <div className="message">
          <OpenClownFace />
          <p className="speech">
            hey!! i built all of this, ask me anything. <strong>{CLOWN_WARNING}</strong>
          </p>
        </div>
        {messages.map((m) => (
          <div key={m.key} ref={latest} className="message">
            <OpenClownFace mood={m.key === "change" ? "Happy" : "IdleClown"} />
            <p className="speech">
              <span className="small">
                {clock(m.minute)} · {m.about}
              </span>
              {m.text}
            </p>
          </div>
        ))}
      </section>

      <footer className="row">
        <button onClick={() => dispatch({ type: "GO_TO_DEMO" })}>Go to the demo</button>
        {minute < CHANGE_AT && <p className="small">Leaving now skips ahead to 3 AM first.</p>}
      </footer>
    </main>
  );
}
