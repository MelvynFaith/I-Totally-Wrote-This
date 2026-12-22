import { ASK_COST, CHANGE_AT, NIGHT_MINUTES, READ_COST } from "../../shared/balance.js";
import { rng, shuffle } from "./rng.js";
import type { RunState } from "./reducer.js";

export type Action = "read" | "ask";
const COST: Record<Action, number> = { read: READ_COST, ask: ASK_COST };

export const fits = (state: RunState, action: Action) => state.minute + COST[action] <= NIGHT_MINUTES;

export const reads = (state: RunState, cardId: string) =>
  state.log.filter((e) => e.action === "read" && e.cardId === cardId).length;

/** The changeable card, other than the lie, that was read most. Ties are broken by seed. */
function pickChanged(state: RunState): string {
  const open = shuffle(
    state.cards.filter((c) => c.change && c.id !== state.wrongCard),
    rng(state.seed, 2),
  );
  return open.sort((a, b) => reads(state, b.id) - reads(state, a.id))[0]!.id;
}

function applyChangeIfDue(state: RunState): RunState {
  if (state.changed || state.minute < CHANGE_AT) return state;
  return { ...state, changed: { cardId: pickChanged(state), minute: state.minute } };
}

export function act(state: RunState, action: Action, cardId: string): RunState {
  if (!fits(state, action) || !state.cards.some((c) => c.id === cardId)) return state;
  const sawChange = state.changed?.cardId === cardId;
  return applyChangeIfDue({
    ...state,
    log: [...state.log, { action, cardId, minute: state.minute, changed: sawChange }],
    open: action === "read" ? { cardId, changed: sawChange } : state.open,
    minute: state.minute + COST[action],
  });
}

/** Three demo cards in random order, and the fourth in reserve. */
function demoCards(state: RunState): { order: string[]; reserve: string } {
  const rand = rng(state.seed, 3);
  const changed = state.changed!.cardId;
  const others = shuffle(
    state.cards.filter((c) => c.id !== state.wrongCard && c.id !== changed),
    rand,
  ).sort((a, b) => reads(state, a.id) - reads(state, b.id));
  return { order: shuffle([state.wrongCard, changed, others[0]!.id], rand), reserve: others[1]!.id };
}

/** Before 3 AM this only brings the change forward, so nobody walks into one unannounced. */
export function goToDemo(state: RunState): RunState {
  if (!state.changed) {
    return applyChangeIfDue({ ...state, minute: Math.max(state.minute, CHANGE_AT), open: null });
  }
  return { ...state, ...demoCards(state), scene: "demo", index: 0, step: "ask", open: null };
}
