import { useState } from "react";
import { SAMPLE_PROJECT } from "../../shared/sample.js";

export function Title({ onSample, onRepo }: { onSample: () => void; onRepo: (url: string) => void }) {
  const [url, setUrl] = useState("");
  return (
    <main className="title">
      <h1>I Totally Wrote This</h1>
      <p>You vibe-coded the whole project. It works. The demo is in the morning.</p>
      <div className="doors">
        <form
          className="door"
          onSubmit={(e) => {
            e.preventDefault();
            if (url.trim()) onRepo(url.trim());
          }}
        >
          <label htmlFor="repo">Paste your GitHub repo</label>
          <input
            id="repo"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="github.com/you/your-project"
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            required
          />
          <button type="submit">Defend mine</button>
        </form>
        <div className="door">
          <button type="button" className="big" onClick={onSample}>
            No repo? Defend ours.
          </button>
          <p className="small">
            {SAMPLE_PROJECT.name}, a real project built by our team ({SAMPLE_PROJECT.owner}).
          </p>
        </div>
      </div>
      <p className="small">Your public code is sent to an AI service to make the questions. We do not store it.</p>
    </main>
  );
}
