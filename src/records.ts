import { parseRecords, type Records } from "./core/records.js";

const KEY = "i-totally-wrote-this";

// Browsers can refuse storage, for example in private windows. The game then plays on without records.
export function loadRecords(): Records {
  try {
    return parseRecords(localStorage.getItem(KEY));
  } catch {
    return parseRecords(null);
  }
}

export function saveRecords(records: Records): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    // Nothing to do.
  }
}
