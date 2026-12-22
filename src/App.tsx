import { Component, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { SAMPLE_CARDS, SAMPLE_PROJECT } from "../shared/sample.js";
import { ApiFailure, fetchCards, fetchProject, judge } from "./api.js";
import { cue } from "./core/cue.js";
import { judgeRequest } from "./core/demo.js";
import { roasts } from "./core/roasts.js";
import { initialState, reducer } from "./core/reducer.js";
import { ColdOpen } from "./scenes/ColdOpen.js";
import { Demo } from "./scenes/Demo.js";
import { Night } from "./scenes/Night.js";
import { Result } from "./scenes/Result.js";
import { Title } from "./scenes/Title.js";
import { loadSettings, MODES, saveSettings, type Settings as Choice } from "./settings.js";
import { play, setSound } from "./sound.js";
import { Settings } from "./ui/Settings.js";
import "./styles.css";

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function Game() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [repoRoasts, setRepoRoasts] = useState<string[]>([]);
  // Each load gets a new number, so replies for an abandoned run are dropped.
  const run = useRef(0);
  const [settings, setSettings] = useState(loadSettings);
  const [panelOpen, setPanelOpen] = useState(false);
  // Fixed when a run starts, so a change in the panel waits for the next one.
  const [mode, setMode] = useState(settings.mode);
  const choose = (next: Choice) => {
    setSettings(next);
    saveSettings(next);
  };
  const newRun = () => {
    setMode(settings.mode);
    return ++run.current;
  };

  const playing = state.scene === "cold" || state.scene === "night" || state.scene === "demo";
  useEffect(() => {
    if (!playing) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [playing]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.scene]);
  useEffect(() => setSound(settings.sound), [settings.sound]);
  useEffect(() => {
    // Captured before the press does anything. Disabled buttons send no click.
    const pressed = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest("button, input[type=checkbox], input[type=radio], summary")) play("click");
    };
    document.addEventListener("click", pressed, true);
    return () => document.removeEventListener("click", pressed, true);
  }, []);
  const last = useRef(state);
  useEffect(() => {
    const sound = cue(last.current, state);
    last.current = state;
    if (sound) play(sound);
  }, [state]);

  const playSample = () =>
    dispatch({ type: "LOAD_SAMPLE", runId: newRun(), seed: newSeed(), persona: settings.persona, project: SAMPLE_PROJECT, cards: SAMPLE_CARDS });

  async function playRepo(url: string) {
    const runId = newRun();
    dispatch({ type: "LOAD_REPO", runId, seed: newSeed(), persona: settings.persona });
    try {
      const found = await fetchProject(url);
      if (run.current !== runId) return;
      setRepoRoasts(roasts(found));
      dispatch({ type: "PROJECT_ARRIVED", runId, project: found.project, fileNames: found.fileNames });
      const { cards } = await fetchCards(found);
      dispatch({ type: "CARDS_ARRIVED", runId, cards });
    } catch (error) {
      dispatch({ type: "LOAD_FAILED", runId, code: error instanceof ApiFailure ? error.code : "busy" });
    }
  }

  async function answer(text: string) {
    const event = { type: "SUBMIT", text } as const;
    const sent = reducer(state, event);
    if (sent === state) return;
    const request = judgeRequest(state, text, state.persona);
    dispatch(event);
    const { runId, seq } = sent;
    const reading = await judge(request);
    dispatch(reading ? { type: "READING_ARRIVED", runId, seq, reading } : { type: "READING_FAILED", runId, seq });
  }

  const toTitle = () => {
    run.current++;
    dispatch({ type: "TO_TITLE" });
  };

  function scene() {
    switch (state.scene) {
    case "title":
      return <Title onSample={playSample} onRepo={playRepo} />;
    case "cold":
      return <ColdOpen key={state.runId} state={state} roasts={repoRoasts} dispatch={dispatch} onSample={playSample} onBack={toTitle} />;
    case "night":
      return <Night state={state} dispatch={dispatch} warn={mode !== "thesis"} />;
    case "demo":
      return <Demo state={state} dispatch={dispatch} onAnswer={answer} limit={MODES[mode].seconds} paused={panelOpen} />;
    case "result":
      return (
        <Result
          state={state}
          onAgain={() => dispatch({ type: "RESTART", runId: newRun(), seed: newSeed(), persona: settings.persona })}
          onTitle={toTitle}
        />
      );
    }
  }

  // The button comes after the scene, so it is last in keyboard order.
  return (
    <>
      {scene()}
      <Settings settings={settings} onChange={choose} onOpen={setPanelOpen} onQuit={playing ? toTitle : undefined} />
    </>
  );
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main>
        <h1>Something broke on our side.</h1>
        <button onClick={() => location.reload()}>Start again</button>
      </main>
    );
  }
}

export function App() {
  return (
    <Boundary>
      <Game />
    </Boundary>
  );
}
