import { useRef, useState, type ComponentProps } from "react";
import { DODGED, GAMBLE, GAP, GRADES, MAX_POINTS, METER_MAX, METER_START } from "../../shared/balance.js";
import { FINDING_NAMES } from "../../shared/lines.js";
import { PERSONAS } from "../../shared/personas.js";
import type { Persona } from "../../shared/types.js";
import { OUTCOMES } from "../core/outcome.js";
import { shareOf } from "../core/share.js";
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

const signed = (points: number) => (points > 0 ? `+${points}` : `${points}`.replace("-", "−"));

/** Text on the left, a switch on the right. In a group of radios, turning one on turns the others off. */
function Toggle({ title, line, ...input }: { title: string; line: string } & ComponentProps<"input">) {
  return (
    <label className="toggle">
      <span>
        <strong>{title}</strong>
        <small>{line}</small>
      </span>
      <input {...input} />
    </label>
  );
}

export function Settings({ settings, onChange, onOpen, onQuit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const [records, setRecords] = useState(loadRecords);
  const open = () => {
    setRecords(loadRecords());
    onOpen(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <div className="corner">
        <button
          type="button"
          className="quiet"
          onClick={() => {
            onOpen(true);
            help.current?.showModal();
          }}
        >
          <span aria-hidden="true">? </span>How to play
        </button>
        <button type="button" className="quiet" onClick={open}>
          <span aria-hidden="true">⚙ </span>Settings
        </button>
      </div>
      <dialog ref={help} className="settings" aria-labelledby="help-title" onClose={() => onOpen(false)}>
        <h2 id="help-title">How to play</h2>
        <ol>
          <li>You have one night. Read your code, or ask OpenClown. It is faster, and it lies once.</li>
          <li>Something happens at 3 AM.</li>
          <li>Answer three questions, then say how sure you are. A sure bluff fills the LARP meter.</li>
          <li>“I don't know” beats a bluff. Then study what you missed.</li>
        </ol>
        <h3>Grading</h3>
        <table>
          <thead>
            <tr>
              <th scope="col">Your answer</th>
              <th scope="col">I'm sure</th>
              <th scope="col">I think so</th>
            </tr>
          </thead>
          <tbody>
            {(["right", "half", "wrong", "clown"] as const).map((finding) => (
              <tr key={finding}>
                <th scope="row">{FINDING_NAMES[finding]}</th>
                <td>{signed(GAMBLE[finding].sure.points)}</td>
                <td>{signed(GAMBLE[finding].think.points)}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">“I don't know”</th>
              <td colSpan={2}>{signed(GAP.points)}</td>
            </tr>
            <tr>
              <th scope="row">Dodged the question</th>
              <td colSpan={2}>{signed(DODGED.points)}</td>
            </tr>
          </tbody>
        </table>
        <p className="small">
          Three questions, {MAX_POINTS} points at most. Your share of them is your grade:{" "}
          {GRADES.map(([letter, lowest]) => `${letter} from ${Math.round(lowest * 100)}%`).join(", ")}, E below that.
        </p>
        <p className="small">
          The LARP meter is separate: it measures bluffing. It starts at {METER_START}. A sure wrong answer adds{" "}
          {GAMBLE.wrong.sure.meter}, a sure right one takes away {-GAMBLE.right.sure.meter}. At {METER_MAX} you are CAUGHT.
        </p>
        <div className="row foot">
          <button type="button" onClick={() => help.current?.close()}>
            Got it
          </button>
        </div>
      </dialog>
      <dialog ref={dialog} className="settings" aria-labelledby="settings-title" onClose={() => onOpen(false)}>
        <h2 id="settings-title">Settings</h2>
        <fieldset>
          <legend>Mode</legend>
          {(Object.keys(MODES) as Mode[]).map((mode) => (
            <Toggle
              key={mode}
              title={MODES[mode].name}
              line={MODES[mode].line}
              type="radio"
              name="mode"
              checked={settings.mode === mode}
              onChange={() => onChange({ ...settings, mode })}
            />
          ))}
        </fieldset>
        <fieldset>
          <legend>Lecturer</legend>
          {(Object.keys(PERSONAS) as Persona[]).map((persona) => (
            <Toggle
              key={persona}
              title={PERSONAS[persona].name}
              line={PERSONAS[persona].description}
              type="radio"
              name="lecturer"
              checked={settings.persona === persona}
              onChange={() => onChange({ ...settings, persona })}
            />
          ))}
        </fieldset>
        {onQuit && <p className="small">A new mode or lecturer applies from your next run.</p>}
        <fieldset>
          <legend>Sound</legend>
          <Toggle
            title="Sound effects"
            line="A ping at 3 AM, and worse when you are caught."
            type="checkbox"
            role="switch"
            checked={settings.sound}
            onChange={(e) => onChange({ ...settings, sound: e.target.checked })}
          />
        </fieldset>
        <h3>Your record</h3>
        <p>
          {records.best ? `Best: Grade ${records.best.grade}, ${shareOf(records.best.points)}%.` : "No graded run yet."} Special
          endings found: {records.endings.length} of {Object.keys(OUTCOMES).length}.
        </p>
        {records.endings.length > 0 && <p>{records.endings.map((id) => OUTCOMES[id].title).join(" · ")}</p>}
        <div className="row foot">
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
