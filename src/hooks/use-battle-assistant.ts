import { useCallback, useSyncExternalStore } from "react";

import { parseMatchState, type MatchState } from "@/lib/battle-assistant";

const STORAGE_KEY = "metahub.battle-assistant.match";

let cachedRaw: string | null | undefined;
let cached: MatchState = parseMatchState(null);
const listeners = new Set<() => void>();

function read(): MatchState {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseMatchState(raw);
  }
  return cached;
}

function write(next: MatchState): boolean {
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    return false;
  }
  cachedRaw = raw;
  cached = next;
  listeners.forEach((listener) => listener());
  return true;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const getServerSnapshot = (): MatchState | null => null;

/**
 * The current tabletop match state, kept in this device's localStorage.
 * `match` is null until the page has loaded in the browser.
 * `update` returns false when the device refused to save.
 */
export function useBattleAssistant() {
  const match = useSyncExternalStore<MatchState | null>(subscribe, read, getServerSnapshot);

  const update = useCallback(
    (updater: (current: MatchState) => MatchState) => write(updater(read())),
    [],
  );

  /**
   * Runs a state transition against the latest stored match and returns a
   * derived result to the component for transient UI feedback. Use only when
   * the transition must happen exactly once because it consumes randomness.
   */
  const updateWithResult = useCallback(
    <T,>(updater: (current: MatchState) => { state: MatchState; result: T }): T => {
      const next = updater(read());
      write(next.state);
      return next.result;
    },
    [],
  );

  return { match, update, updateWithResult };
}
