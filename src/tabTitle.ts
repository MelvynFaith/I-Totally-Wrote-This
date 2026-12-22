import { useEffect } from "react";

const AWAY = "he is waiting…";

// A run lasts from leaving the title or result screen until one of them is shown again.
let running = false;

/** For the screens outside a run: the title and the result. */
export function useNoRun() {
  useEffect(() => {
    running = false;
    return () => {
      running = true;
    };
  }, []);
}

/** Calls the player back while they are in another tab during a run. */
export function watchTab() {
  const usual = document.title;
  const update = () => {
    document.title = document.hidden && running ? AWAY : usual;
  };
  document.addEventListener("visibilitychange", update);
}
