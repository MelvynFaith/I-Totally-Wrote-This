import { Scorecard, verdictText } from "../ui/Scorecard.js";
import { useEffect, useRef, useState } from "react";
import { changedCode } from "../../shared/change.js";
import { CLOWN_APOLOGY, FINDING_NAMES, GRADE_NOTES } from "../../shared/lines.js";
import deskClown from "../art/assets/DeskClown.png";
import { GradeBadge } from "../art/GradeBadge.js";
import { challengeLink, challengeText } from "../core/challenge.js";
import { OUTCOMES, outcome } from "../core/outcome.js";
import { shareOf, splitLine, wroteShare } from "../core/share.js";
import { addRun } from "../core/records.js";
import type { RunState } from "../core/reducer.js";
import { codeLink, copyText, grade, headline, studyList, tally } from "../core/result.js";
import { loadRecords, saveRecords } from "../records.js";
import { useNoRun } from "../tabTitle.js";
import { Burst } from "../ui/Burst.js";
import { Meter } from "../ui/bits.js";
import { saveReportCard } from "../ui/reportCard.js";
import { CodeView } from "../ui/CodeView.js";
import "./Result.css";

type CopyKind = "study" | "verdict" | "battle" | "link";
const COPY_NAMES: Record<CopyKind, string> = { study: "Study list", verdict: "Verdict", battle: "Larp Battle", link: "Link" };

export function Result({ state, onAgain, onTitle }: { state: RunState; onAgain: () => void; onTitle: () => void }) {
  useNoRun();
  const { cards, turns, changed, coldAnswer } = state;
  const project = state.project!;
  const card = (id: string) => cards.find((c) => c.id === id)!;
  const top = headline(turns);
  const topCard = top && card(top.turn.cardId);
  const topChanged = !!topCard && changed?.cardId === topCard.id;
  // The smallest block of the card that holds every line that settled it.
  const first = top ? Math.min(...top.turn.lines) : 0;
  const last = top ? Math.max(...top.turn.lines) : 0;
  const letter = grade(turns);
  const { meter, caught } = tally(turns);
  const battle = useRef<HTMLDialogElement>(null);
  const share = wroteShare(turns);
  const study = studyList(state);
  const lied = card(state.wrongCard);
  const moved = card(changed!.cardId);
  const line = moved.change!.line - moved.start;
  const disputed = turns.filter((t) => t.disputed);
  const understood = turns.some((t) => t.cardId === moved.id && t.finding === "yesterday" && !t.disputed);
  const [copy, setCopy] = useState<{ kind: CopyKind; fallback?: string } | null>(null);

  const ending = outcome(turns);
  const [before] = useState(loadRecords);
  const records = addRun(before, turns);
  useEffect(() => saveRecords(records), []);
  const newBest = !!before.best && !!records.best && records.best.points > before.best.points;
  const [imageFailed, setImageFailed] = useState(false);

  async function copyToClipboard(kind: CopyKind) {
    const text =
      kind === "study" ? copyText(state)
      : kind === "verdict" ? verdictText(state)
      : kind === "link" ? challengeLink(project)
      : `${verdictText(state)}\n\n${challengeText(project)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ kind });
    } catch {
      setCopy({ kind, fallback: text });
    }
  }

  const feedback = (kind: CopyKind) => (
    <span role="status">
      {copy?.kind === kind && (copy.fallback
        ? <textarea readOnly rows={{ study: 8, verdict: 3, battle: 6, link: 1 }[kind]} autoFocus onFocus={e => e.target.select()}
            value={copy.fallback} aria-label={COPY_NAMES[kind]} />
        : "Copied.")}
    </span>
  );

  return (
    <main className="result">
      <section className="headline">
        <div className="record"><strong>I Totally Wrote This</strong><span>{project.name}</span></div>
        {letter ? (
          <div className="award slam">
            <div className="badge">
              <GradeBadge grade={letter} />
              <Burst />
            </div>
            <h1 className="grade">
              Grade {letter}
            </h1>
          </div>
        ) : (
          <h1>Too much in dispute to grade.</h1>
        )}
        <p className="grade-note">“{GRADE_NOTES[letter ?? "ungraded"]}”</p>
        {share !== null && (
          <p className="wrote">
            Lecturer's verdict: you wrote <b>{share}%</b> of this.
            <small>{splitLine(share)}</small>
          </p>
        )}
        {ending && (
          <p className="ending">
            <strong>{OUTCOMES[ending].title}</strong> {OUTCOMES[ending].line}
          </p>
        )}
        <Scorecard state={state} />
        <Meter value={meter} from={0} caught={caught} />
        {coldAnswer && <p className="boast"><strong>“You built this?”</strong> “{coldAnswer}”</p>}
        {top && topCard && (
          <>
            <h2>{top.kind === "bluff" ? "Worst bluff" : "Best defence"}</h2>
            <blockquote>{top.turn.answers.join(" … ")}</blockquote>
            {topChanged && <p className="small">The line as it was after the 3 AM change:</p>}
            <CodeView
              path={topCard.path}
              start={first}
              code={(topChanged ? changedCode(topCard) : topCard.code).slice(first - topCard.start, last - topCard.start + 1)}
              highlight={top.turn.lines}
            />
          </>
        )}
      </section>
      <div className="row verdict-actions">
        <button onClick={onAgain}>Play again</button>
        <button className="quiet" onClick={() => copyToClipboard("verdict")}>Copy verdict</button>
        <button className="quiet" onClick={() => battle.current?.showModal()}>Larp Battle</button>
        <button className="quiet" onClick={() => saveReportCard(state).then(() => setImageFailed(false), () => setImageFailed(true))}>
          Save image
        </button>
        {feedback("verdict")}
        {imageFailed && <span role="alert">Your browser could not make the image.</span>}
        <small>Scores only. No code or answers.</small>
        {records.best && (
          <small>
            {newBest ? "New personal best" : "Your best"}: Grade {records.best.grade}, {shareOf(records.best.points)}%. Special endings
            found: {records.endings.length} of {Object.keys(OUTCOMES).length}.
          </small>
        )}
      </div>

      <dialog ref={battle} className="settings" aria-labelledby="battle-title" onClose={() => setCopy(null)}>
        <h2 id="battle-title">Larp Battle</h2>
        <p>
          Send this link to a friend.{" "}
          {project.sample ? "They defend our project, like you did." : <>They defend the same repo, <strong>{project.name}</strong>.</>}{" "}
          The higher percentage wins.
        </p>
        <input readOnly value={challengeLink(project)} aria-label="Challenge link" onFocus={(e) => e.target.select()} />
        <div className="row">
          <button autoFocus onClick={() => copyToClipboard("link")}>Copy link</button>
          <button className="quiet" onClick={() => copyToClipboard("battle")}>Copy link and my result</button>
          {feedback("link")}
          {feedback("battle")}
        </div>
        <div className="row foot">
          <button className="quiet" onClick={() => battle.current?.close()}>Close</button>
        </div>
      </dialog>

      <section>
        <h2>Study list: read these next</h2>
        {study.length === 0 && <p>Nothing on the list. You knew all of it.</p>}
        {study.map(({ card: c, turn }) => (
          <article key={c.id} className="card">
            <h3>
              {c.title} <span className="tag">{turn ? FINDING_NAMES[turn.finding] : "not asked"}</span>
            </h3>
            <p>{c.question}</p>
            {turn && <p className="small">You said: “{turn.answers.join(" … ")}”</p>}
            <p>
              <strong>What your code really does:</strong> {c.answer}
            </p>
            <CodeView path={c.path} start={c.start} code={c.code} highlight={c.keyLines} />
            <a href={codeLink(project, c)} target="_blank" rel="noreferrer">
              Open these lines on GitHub
            </a>
          </article>
        ))}
        {study.length > 0 && (
          <>
            <button onClick={() => copyToClipboard("study")}>Copy study list</button>
            {feedback("study")}
          </>
        )}
      </section>

      <section>
        <h2 className="tricks"><img src={deskClown} alt="" />OpenClown's tricks: not real problems in your code</h2>
        <article className="card">
          <h3>The wrong summary: {lied.title}</h3>
          <p className="small">It would have told you: “{lied.wrongSummary}”</p>
          <p>
            <strong>In fact:</strong> {lied.goodSummary}
          </p>
          <p>
            <strong>OpenClown:</strong> “{CLOWN_APOLOGY}”
          </p>
        </article>
        <article className="card">
          <h3>The 3 AM change: {moved.title}</h3>
          <p className="small">Your original line:</p>
          <CodeView path={moved.path} start={moved.change!.line} code={[moved.code[line]!]} />
          <p className="small">What OpenClown turned it into:</p>
          <CodeView path={moved.path} start={moved.change!.line} code={[changedCode(moved)[line]!]} />
          {understood && <p>You answered from your real code, so you understood it.</p>}
          <p>This change only existed inside the game. The repo was never touched.</p>
        </article>
        {disputed.map((t, i) => (
          <article key={i} className="card">
            <h3>
              {card(t.cardId).title} <span className="tag">you disputed this</span>
            </h3>
            <p>{card(t.cardId).question}</p>
          </article>
        ))}
      </section>

      <footer className="row">
        <button className="quiet" onClick={onTitle}>
          Try another repo
        </button>
      </footer>
    </main>
  );
}
