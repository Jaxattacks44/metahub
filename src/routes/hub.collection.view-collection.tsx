import { Link, createFileRoute } from "@tanstack/react-router";
import { Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { CollectionPage, dialogClass } from "@/components/collection/collection-page";
import { OptionPills, QuantityStepper } from "@/components/collection/controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCollection } from "@/hooks/use-collection";
import {
  FINISHES,
  MAX_QUANTITY,
  collectionStats,
  conditionName,
  filterEntries,
  finishLabel,
  isFinish,
  type CollectionEntry,
  type Finish,
} from "@/lib/collection";
import { cardImageUrl } from "@/lib/tcgdex";

const description = "Browse the Pokémon cards saved in your MetaHub collection binder.";
const FILTERS = [{ id: "all", label: "All" }, ...FINISHES] as const;
type Filter = Finish | "all";

export const Route = createFileRoute("/hub/collection/view-collection")({
  validateSearch: z.object({
    q: z.coerce.string().optional(),
    finish: z.coerce.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "View Collection — MetaHub" },
      { name: "description", content: description },
      { property: "og:title", content: "View Collection — MetaHub" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ViewCollectionPage,
});

const gridClass = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5";

function ViewCollectionPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { entries, adjust, remove } = useCollection();
  const [text, setText] = useState(search.q ?? "");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const filter: Filter = isFinish(search.finish) ? search.finish : "all";

  const setSearch = (nextText: string, nextFilter: Filter) => {
    const next: { q?: string; finish?: string } = {};
    if (nextText.trim()) next.q = nextText;
    if (nextFilter !== "all") next.finish = nextFilter;
    void navigate({ to: ".", search: next, replace: true });
  };

  const stats = collectionStats(entries ?? []);
  const visible = filterEntries(entries ?? [], filter, text);
  const selected = entries?.find((e) => e.key === selectedKey) ?? null;

  return (
    <CollectionPage
      title="View Collection"
      subtitle="Your binder of saved cards."
      aside={
        <dl className="flex shrink-0 gap-2">
          <Stat label="Total cards" value={entries ? stats.total : "–"} />
          <Stat label="Unique cards" value={entries ? stats.unique : "–"} />
        </dl>
      }
    >
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <OptionPills
          label="Filter by finish"
          options={FILTERS}
          value={filter}
          onChange={(f) => setSearch(text, f)}
        />
        <div className="relative w-full md:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-primary" />
          <input
            type="search"
            aria-label="Search your cards by name"
            placeholder="Search your cards"
            autoComplete="off"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSearch(e.target.value, filter);
            }}
            className="h-10 w-full rounded-full border border-border bg-card/60 pr-4 pl-10 text-base text-foreground backdrop-blur-md transition-colors placeholder:text-muted-foreground focus-visible:border-primary/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40 md:text-sm"
          />
        </div>
      </div>

      <div className="mt-6 flex-1">
        {entries === null ? (
          <div className={gridClass} aria-busy="true" aria-label="Loading your collection">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="aspect-[600/825] animate-pulse rounded-xl bg-card/60" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
            <p className="text-lg font-medium text-foreground">Your binder is empty</p>
            <p className="text-sm text-muted-foreground">
              Search for a card and add it to start your collection.
            </p>
            <Button asChild className="rounded-full">
              <Link to="/hub/collection/add-to-collection">Add cards</Link>
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
            No saved cards match these filters.
          </p>
        ) : (
          <ul className={gridClass}>
            {visible.map((entry, i) => (
              <li key={entry.key}>
                <button
                  type="button"
                  onClick={() => setSelectedKey(entry.key)}
                  className="group relative flex w-full flex-col text-left focus-visible:outline-hidden"
                >
                  <span className="relative block w-full rounded-xl border border-border bg-card/40 p-1.5 transition duration-200 group-hover:-translate-y-1 group-hover:border-primary/60 group-hover:shadow-glow-sm group-focus-visible:border-primary group-focus-visible:ring-2 group-focus-visible:ring-ring">
                    <img
                      src={cardImageUrl(entry.image, "high")}
                      alt=""
                      width={600}
                      height={825}
                      loading={i < 5 ? "eager" : "lazy"}
                      className="aspect-[600/825] w-full rounded-lg bg-muted/40 object-contain"
                    />
                    <span className="absolute top-3 right-3 rounded-full border border-primary/50 bg-background/85 px-2 py-0.5 text-xs font-semibold text-primary tabular-nums backdrop-blur-sm">
                      ×{entry.quantity}
                    </span>
                  </span>
                  <span className="mt-2 truncate px-1 text-sm font-medium text-foreground">
                    {entry.name}
                  </span>
                  <span className="truncate px-1 text-xs text-muted-foreground">
                    {entry.condition} · {finishLabel(entry.finish)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelectedKey(null)}>
        {selected && (
          <DetailDialog
            entry={selected}
            onAdjust={(delta) => {
              if (!adjust(selected.key, delta)) toast.error("Couldn't save this change.");
            }}
            onRemove={() => {
              if (remove(selected.key)) {
                toast.success(`Removed ${selected.name} from your collection`);
                setSelectedKey(null);
              } else {
                toast.error("Couldn't save this change.");
              }
            }}
          />
        )}
      </Dialog>
    </CollectionPage>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-border bg-card/50 px-4 py-2 backdrop-blur-md">
      <dt className="text-[0.6875rem] font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="text-xl font-semibold text-primary tabular-nums">{value}</dd>
    </div>
  );
}

function DetailDialog({
  entry,
  onAdjust,
  onRemove,
}: {
  entry: CollectionEntry;
  onAdjust: (delta: number) => void;
  onRemove: () => void;
}) {
  return (
    <DialogContent className={`${dialogClass} sm:max-w-xl`}>
      <div className="grid gap-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-center">
        <img
          src={cardImageUrl(entry.image, "high")}
          alt={entry.name}
          width={600}
          height={825}
          className="mx-auto aspect-[600/825] w-40 rounded-xl object-contain drop-shadow-glow sm:w-full"
        />
        <div className="grid gap-4">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="leading-tight">{entry.name}</DialogTitle>
            <DialogDescription>{entry.cardId}</DialogDescription>
          </DialogHeader>

          <dl className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-border bg-card/50 px-3 py-2">
              <dt className="text-xs text-muted-foreground">Condition</dt>
              <dd className="text-sm font-medium text-foreground">
                {entry.condition} · {conditionName(entry.condition)}
              </dd>
            </div>
            <div className="rounded-xl border border-border bg-card/50 px-3 py-2">
              <dt className="text-xs text-muted-foreground">Finish</dt>
              <dd className="text-sm font-medium text-foreground">{finishLabel(entry.finish)}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <QuantityStepper
              value={entry.quantity}
              onChange={(next) => onAdjust(next - entry.quantity)}
              max={MAX_QUANTITY}
            />
            <Button
              variant="outline"
              className="rounded-full border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onRemove}
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}
