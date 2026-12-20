export const GAMES = [
  { id: "pokemon", label: "Pokémon TCG" },
  { id: "one-piece", label: "One Piece" },
  { id: "magic", label: "Magic: The Gathering" },
  { id: "lorcana", label: "Disney Lorcana" },
] as const;

export type GameId = (typeof GAMES)[number]["id"];
export const DEFAULT_GAME: GameId = "pokemon";

export const ACCENTS = [
  { id: "cyan", label: "Cyan", swatch: "bg-accent-cyan" },
  { id: "purple", label: "Purple", swatch: "bg-accent-purple" },
  { id: "amber", label: "Amber", swatch: "bg-accent-amber" },
  { id: "emerald", label: "Emerald", swatch: "bg-accent-emerald" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];
export const DEFAULT_ACCENT: AccentId = "cyan";

export function isGameId(value: unknown): value is GameId {
  return GAMES.some((g) => g.id === value);
}

export function isAccentId(value: unknown): value is AccentId {
  return ACCENTS.some((a) => a.id === value);
}

export function gameLabel(id: GameId): string {
  return GAMES.find((g) => g.id === id)?.label ?? "";
}
