import { TitleArt } from "../art/TitleArt.js";
import { useState } from "react";
import { SAMPLE_PROJECT } from "../../shared/sample.js";
import { BedroomNight } from "../art/BedroomNight.js";

export function Title({ onSample, onRepo }: { onSample: () => void; onRepo: (url: string) => void }) {
  const [url, setUrl] = useState("");
  return (
    <main className="title">
      <div className="intro">
        <div>
          <TitleArt />
          <p className="story">AI built your project. At 5 AM, you have to explain it.</p>
          <p>Spend the night reading code or ask OpenClown for shortcuts. One of its four answers is wrong.</p>
          <p>Face three questions. Bluff and your own code can give you away.</p>
        </div>
        <BedroomNight />
      </div>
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
          <button type="submit">Defend mine →</button>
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
