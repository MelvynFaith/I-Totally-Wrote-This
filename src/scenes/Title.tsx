import { useState } from "react";
import { StudyRoom } from "../art/StudyRoom.js";
import { TitleArt } from "../art/TitleArt.js";
import { challengedRepo } from "../core/challenge.js";
import { useNoRun } from "../tabTitle.js";
import "./Title.css";
import "./TitleFooter.css";

export function Title({ onSample, onRepo }: { onSample: () => void; onRepo: (url: string) => void }) {
  useNoRun();
  const [challenge] = useState(() => challengedRepo(window.location.search));
  const [url, setUrl] = useState(challenge ? `github.com/${challenge}` : "");
  const [custom, setCustom] = useState(challenge !== null);
  return (
    <main className="title">
      <StudyRoom />
      <TitleArt />
      {!custom ? (
        <>
          <p className="premise">AI built your project.<br />At <strong>5 AM</strong>, you have to explain it.</p>
          <div className="start-menu">
            <button onClick={onSample}>No repo? Defend ours.</button>
            <button className="quiet" onClick={() => setCustom(true)}>Defend my repo</button>
          </div>
          <p className="rules">Four hours. Three questions. One AI lie.</p>
        </>
      ) : (
        <form className="start-menu repo-menu" onSubmit={event => {
          event.preventDefault();
          if (url.trim()) onRepo(url.trim());
        }} onKeyDown={event => {
          if (event.key === "Escape") setCustom(false);
        }}>
          {challenge && <p><strong>You have been challenged to a Larp Battle.</strong></p>}
          <label htmlFor="repo">Paste your public GitHub repo</label>
          <input id="repo" autoFocus value={url} onChange={event => setUrl(event.target.value)}
            placeholder="github.com/you/your-project" autoComplete="off" spellCheck={false} maxLength={200} required />
          <p className="small">Your public code is sent to an AI service to make the questions. We do not store it.</p>
          <button type="submit" disabled={!url.trim()}>Defend mine →</button>
          <button type="button" className="quiet" onClick={() => setCustom(false)}>Back</button>
        </form>
      )}
      <p className="made-by">Made by two students and, yes, some AI.</p>
    </main>
  );
}
