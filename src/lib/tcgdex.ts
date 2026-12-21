import { z } from "zod";

const BASE_URL = "https://api.tcgdex.net/v2/en";

const cardListSchema = z.array(
  z.object({
    id: z.string(),
    localId: z.string().optional(),
    name: z.string(),
    image: z.string().optional(),
  }),
);

export type CardResult = { id: string; localId: string; name: string; image: string };

/** Searches Pokémon cards by name; cards without artwork are left out. */
export async function searchCards(query: string, signal?: AbortSignal): Promise<CardResult[]> {
  const res = await fetch(
    `${BASE_URL}/cards?name=${encodeURIComponent(query)}`,
    signal ? { signal } : {},
  );
  if (!res.ok) throw new Error(`Card search failed (${res.status})`);
  const cards = cardListSchema.parse(await res.json());
  return cards.flatMap((c) =>
    c.image ? [{ id: c.id, localId: c.localId ?? "", name: c.name, image: c.image }] : [],
  );
}

export function cardImageUrl(image: string, quality: "low" | "high"): string {
  return `${image}/${quality}.webp`;
}
