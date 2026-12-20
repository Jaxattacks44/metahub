import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  DEFAULT_ACCENT,
  DEFAULT_GAME,
  isAccentId,
  isGameId,
  type AccentId,
  type GameId,
} from "@/lib/games";

type AppSettings = {
  game: GameId;
  setGame: (game: GameId) => void;
  accent: AccentId;
  setAccent: (accent: AccentId) => void;
};

const AppSettingsContext = createContext<AppSettings | null>(null);

const GAME_KEY = "metahub.game";
const ACCENT_KEY = "metahub.accent";

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [game, setGame] = useState<GameId>(DEFAULT_GAME);
  const [accent, setAccent] = useState<AccentId>(DEFAULT_ACCENT);
  const [loaded, setLoaded] = useState(false);

  // Restore the last choices after the page has loaded in the browser.
  useEffect(() => {
    try {
      const storedGame = window.localStorage.getItem(GAME_KEY);
      const storedAccent = window.localStorage.getItem(ACCENT_KEY);
      if (isGameId(storedGame)) setGame(storedGame);
      if (isAccentId(storedAccent)) setAccent(storedAccent);
    } catch {
      // Storage unavailable: keep the defaults.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    document.documentElement.setAttribute("data-accent", accent);
    try {
      window.localStorage.setItem(ACCENT_KEY, accent);
      window.localStorage.setItem(GAME_KEY, game);
    } catch {
      // Ignore storage failures.
    }
  }, [accent, game, loaded]);

  const value = useMemo(() => ({ game, setGame, accent, setAccent }), [game, accent]);

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

export function useAppSettings(): AppSettings {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) throw new Error("useAppSettings must be used inside AppSettingsProvider");
  return ctx;
}
