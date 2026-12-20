import { describe, expect, it } from "vitest";

import {
  addToCollection,
  changeQuantity,
  collectionStats,
  filterEntries,
  removeEntry,
  type CollectionEntry,
} from "@/lib/collection";

const charizard = { id: "base1-4", name: "Charizard", image: "https://img/base1/4" };
const pikachu = { id: "base1-58", name: "Pikachu", image: "https://img/base1/58" };

function sample(): CollectionEntry[] {
  let entries: CollectionEntry[] = [];
  entries = addToCollection(entries, charizard, { quantity: 2, condition: "NM", finish: "holo" }, 1);
  entries = addToCollection(entries, charizard, { quantity: 1, condition: "LP", finish: "normal" }, 2);
  entries = addToCollection(entries, pikachu, { quantity: 3, condition: "NM", finish: "reverse-holo" }, 3);
  return entries;
}

describe("collection", () => {
  it("stacks the same card, condition and finish onto one entry", () => {
    const entries = addToCollection(sample(), charizard, { quantity: 1, condition: "NM", finish: "holo" }, 4);
    expect(entries).toHaveLength(3);
    expect(entries.find((e) => e.key === "base1-4|NM|holo")?.quantity).toBe(3);
  });

  it("keeps a different condition or finish as its own entry", () => {
    const keys = sample().map((e) => e.key);
    expect(keys).toContain("base1-4|NM|holo");
    expect(keys).toContain("base1-4|LP|normal");
  });

  it("counts every copy as total and each distinct card once as unique", () => {
    expect(collectionStats(sample())).toEqual({ total: 6, unique: 2 });
  });

  it("changes quantity with + and - but never below 1", () => {
    const key = "base1-4|LP|normal";
    const up = changeQuantity(sample(), key, 1);
    expect(up.find((e) => e.key === key)?.quantity).toBe(2);
    const down = changeQuantity(sample(), key, -1);
    expect(down.find((e) => e.key === key)?.quantity).toBe(1);
  });

  it("removes an entry", () => {
    const entries = removeEntry(sample(), "base1-58|NM|reverse-holo");
    expect(entries.map((e) => e.cardId)).toEqual(["base1-4", "base1-4"]);
  });

  it("filters by finish and by name", () => {
    expect(filterEntries(sample(), "holo", "").map((e) => e.key)).toEqual(["base1-4|NM|holo"]);
    expect(filterEntries(sample(), "all", "pika").map((e) => e.name)).toEqual(["Pikachu"]);
    expect(filterEntries(sample(), "normal", "pika")).toEqual([]);
  });
});
