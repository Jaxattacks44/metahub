import { z } from "zod";

export const CONDITIONS = [
  { id: "NM", label: "NM", name: "Near Mint" },
  { id: "LP", label: "LP", name: "Lightly Played" },
  { id: "MP", label: "MP", name: "Moderately Played" },
  { id: "HP", label: "HP", name: "Heavily Played" },
  { id: "DMG", label: "DMG", name: "Damaged" },
] as const;
export type Condition = (typeof CONDITIONS)[number]["id"];

export const FINISHES = [
  { id: "normal", label: "Normal" },
  { id: "holo", label: "Holo" },
  { id: "reverse-holo", label: "Reverse Holo" },
] as const;
export type Finish = (typeof FINISHES)[number]["id"];

export const MAX_QUANTITY = 999;

const entrySchema = z.object({
  /** cardId + condition + finish: one row per distinct copy type. */
  key: z.string(),
  cardId: z.string(),
  name: z.string(),
  /** TCGdex image base URL, without the quality suffix. */
  image: z.string(),
  condition: z.enum(["NM", "LP", "MP", "HP", "DMG"]),
  finish: z.enum(["normal", "holo", "reverse-holo"]),
  quantity: z.number().int().positive(),
  addedAt: z.number(),
});
export type CollectionEntry = z.infer<typeof entrySchema>;

export type CardInput = { id: string; name: string; image: string };
export type CopyOptions = { quantity: number; condition: Condition; finish: Finish };

export function isFinish(value: unknown): value is Finish {
  return FINISHES.some((f) => f.id === value);
}

export function finishLabel(finish: Finish): string {
  return FINISHES.find((f) => f.id === finish)?.label ?? finish;
}

export function conditionName(condition: Condition): string {
  return CONDITIONS.find((c) => c.id === condition)?.name ?? condition;
}

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(value)));
}

/** Reads saved data, dropping anything that isn't a valid entry. */
export function parseCollection(raw: string | null): CollectionEntry[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.flatMap((item) => {
      const parsed = entrySchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  } catch {
    return [];
  }
}

/** Adds copies of a card. The same card in the same condition and finish stacks onto one entry. */
export function addToCollection(
  entries: CollectionEntry[],
  card: CardInput,
  options: CopyOptions,
  now: number,
): CollectionEntry[] {
  const quantity = clampQuantity(options.quantity);
  const key = `${card.id}|${options.condition}|${options.finish}`;
  if (entries.some((e) => e.key === key)) {
    return entries.map((e) =>
      e.key === key ? { ...e, quantity: clampQuantity(e.quantity + quantity) } : e,
    );
  }
  return [
    {
      key,
      cardId: card.id,
      name: card.name,
      image: card.image,
      condition: options.condition,
      finish: options.finish,
      quantity,
      addedAt: now,
    },
    ...entries,
  ];
}

/** Changes an entry's quantity; it never drops below 1 (use removeEntry to delete). */
export function changeQuantity(
  entries: CollectionEntry[],
  key: string,
  delta: number,
): CollectionEntry[] {
  return entries.map((e) =>
    e.key === key ? { ...e, quantity: clampQuantity(e.quantity + delta) } : e,
  );
}

export function removeEntry(entries: CollectionEntry[], key: string): CollectionEntry[] {
  return entries.filter((e) => e.key !== key);
}

/** total = every copy owned; unique = distinct cards, whatever their condition or finish. */
export function collectionStats(entries: CollectionEntry[]): { total: number; unique: number } {
  return {
    total: entries.reduce((sum, e) => sum + e.quantity, 0),
    unique: new Set(entries.map((e) => e.cardId)).size,
  };
}

export function filterEntries(
  entries: CollectionEntry[],
  finish: Finish | "all",
  query: string,
): CollectionEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter(
    (e) => (finish === "all" || e.finish === finish) && (!q || e.name.toLowerCase().includes(q)),
  );
}
