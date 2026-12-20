import { useCallback, useSyncExternalStore } from "react";

import {
  addToCollection,
  changeQuantity,
  parseCollection,
  removeEntry,
  type CardInput,
  type CollectionEntry,
  type CopyOptions,
} from "@/lib/collection";

const STORAGE_KEY = "metahub.collection.pokemon";

let cachedRaw: string | null | undefined;
let cached: CollectionEntry[] = [];
const listeners = new Set<() => void>();

function read(): CollectionEntry[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseCollection(raw);
  }
  return cached;
}

function write(next: CollectionEntry[]): boolean {
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    return false;
  }
  cachedRaw = raw;
  cached = next;
  listeners.forEach((l) => l());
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

const getServerSnapshot = (): CollectionEntry[] | null => null;

/**
 * The saved card collection, kept in this device's localStorage.
 * `entries` is null until the page has loaded in the browser.
 * Each action returns false when the device refused to save.
 */
export function useCollection() {
  const entries = useSyncExternalStore<CollectionEntry[] | null>(
    subscribe,
    read,
    getServerSnapshot,
  );

  const add = useCallback(
    (card: CardInput, options: CopyOptions) =>
      write(addToCollection(read(), card, options, Date.now())),
    [],
  );
  const adjust = useCallback(
    (key: string, delta: number) => write(changeQuantity(read(), key, delta)),
    [],
  );
  const remove = useCallback((key: string) => write(removeEntry(read(), key)), []);

  return { entries, add, adjust, remove };
}
