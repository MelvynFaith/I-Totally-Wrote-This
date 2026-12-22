import { useRef, useState } from "react";
import { PERSONAS } from "../../shared/personas.js";
import type { Persona } from "../../shared/types.js";
import { OUTCOMES } from "../core/outcome.js";
import { loadRecords } from "../records.js";
import { MODES, type Mode, type Settings as Choice } from "../settings.js";
import "./Settings.css";

interface Props {
  settings: Choice;
  onChange: (settings: Choice) => void;
  onOpen: (open: boolean) => void;
  /** Present only during a run. */
  onQuit?: () => void;
}

export function Settings({ settings, onChange, onOpen, onQuit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [records, setRecords] = useState(loadRecords);
  const open = () => {
    setRecords(loadRecords());
    onOpen(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="quiet gear" onClick={open}>
        <span aria-hidden="true">⚙ </span>Settings
      </button>
      <dialog ref={dialog} className="settings" aria-labelledby="settings-title" onClose={() => onOpen(false)}>
        <h2 id="settings-title">Settings</h2>
        <fieldset>
          <legend>Mode</legend>
          {(Object.keys(MODES) as Mode[]).map((mode) => (
            <label key={mode}>
              <input type="radio" name="mode" checked={settings.mode === mode} onChange={() => onChange({ ...settings, mode })} />
              <span>
                <strong>{MODES[mode].name}:</strong> {MODES[mode].line}
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Lecturer</legend>
          {(Object.keys(PERSONAS) as Persona[]).map((persona) => (
            <label key={persona}>
              <input type="radio" name="lecturer" checked={settings.persona === persona} onChange={() => onChange({ ...settings, persona })} />
              <span>
                <strong>{PERSONAS[persona].name}:</strong> {PERSONAS[persona].description}
              </span>
            </label>
          ))}
        </fieldset>
        {onQuit && <p className="small">A new mode or lecturer applies from your next run.</p>}
        <label>
          <input type="checkbox" checked={settings.sound} onChange={(e) => onChange({ ...settings, sound: e.target.checked })} />
          <span>Sound {settings.sound ? "on" : "off"}</span>
        </label>
        <h3>How to play</h3>
        <ol>
          <li>You have one night. Read your code or ask OpenClown.</li>
          <li>At 3 AM, OpenClown changes one line.</li>
          <li>Answer three questions, then say how sure you are.</li>
          <li>Study what you could not explain.</li>
        </ol>
        <h3>Your record</h3>
        <p>
          {records.best ? `Best: Grade ${records.best.grade}, ${records.best.points} points.` : "No graded run yet."} Special
          endings found: {records.endings.length} of {Object.keys(OUTCOMES).length}.
        </p>
        {records.endings.length > 0 && <p>{records.endings.map((id) => OUTCOMES[id].title).join(" · ")}</p>}
        <div className="row">
          <button type="button" onClick={close}>
            Close
          </button>
          {onQuit && (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                close();
                onQuit();
              }}
            >
              Quit to title
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
