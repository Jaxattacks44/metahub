import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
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
  CONDITIONS,
  FINISHES,
  MAX_QUANTITY,
  finishLabel,
  type Condition,
  type Finish,
} from "@/lib/collection";
import { cardImageUrl, searchCards, type CardResult } from "@/lib/tcgdex";

const description = "Search real Pokémon cards and add them to your MetaHub collection.";
const PAGE_SIZE = 60;
const MIN_QUERY = 2;

export const Route = createFileRoute("/hub/collection/add-to-collection")({
  validateSearch: z.object({ q: z.coerce.string().optional() }),
  head: () => ({
    meta: [
      { title: "Add to Collection — MetaHub" },
      { name: "description", content: description },
      { property: "og:title", content: "Add to Collection — MetaHub" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AddToCollectionPage,
});

function AddToCollectionPage() {
  const { q } = Route.useSearch();
  const query = (q ?? "").trim();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(query);
  const [selected, setSelected] = useState<CardResult | null>(null);

  // Keep the search in the address bar shortly after the user stops typing.
  useEffect(() => {
    const next = text.trim();
    if (next === query) return;
    const timer = setTimeout(() => {
      void navigate({ to: ".", search: next ? { q: next } : {}, replace: true });
    }, 350);
    return () => clearTimeout(timer);
  }, [text, query, navigate]);

  return (
    <CollectionPage
      title="Add to Collection"
      subtitle="Search for a Pokémon card, then pick it to save your copies."
    >
      <form
        role="search"
        className="relative mt-6 max-w-xl"
        onSubmit={(e) => {
          e.preventDefault();
          const next = text.trim();
          void navigate({ to: ".", search: next ? { q: next } : {}, replace: true });
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-primary" />
        <input
          type="search"
          aria-label="Search cards by name"
          placeholder="Search cards, e.g. Charizard"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="h-12 w-full rounded-full border border-border bg-card/60 pr-4 pl-11 text-base text-foreground backdrop-blur-md transition-colors placeholder:text-muted-foreground focus-visible:border-primary/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </form>

      <div className="mt-6 flex-1">
        {query.length < MIN_QUERY ? (
          <Hint>
            {query.length === 0
              ? "Type a card name to see real cards with their artwork."
              : "Keep typing — enter at least 2 letters."}
          </Hint>
        ) : (
          <Results key={query} query={query} onPick={setSelected} />
        )}
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <AddDialog key={selected.id} card={selected} onDone={() => setSelected(null)} />
        )}
      </Dialog>
    </CollectionPage>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

const gridClass = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6";

function Results({ query, onPick }: { query: string; onPick: (card: CardResult) => void }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
    queryKey: ["tcgdex", "cards", query.toLowerCase()],
    queryFn: ({ signal }) => searchCards(query, signal),
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });

  if (isPending) {
    return (
      <div className={gridClass} aria-busy="true" aria-label="Searching cards">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="aspect-[245/400] animate-pulse rounded-xl bg-card/60" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
        <p className="text-sm text-muted-foreground">
          The card search didn't respond. Check your connection and try again.
        </p>
        <Button variant="outline" className="rounded-full" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (data.length === 0) {
    return <Hint>No cards with artwork found for “{query}”. Try another name.</Hint>;
  }

  const visible = data.slice(0, shown);

  return (
    <div className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <p className="mb-3 text-sm text-muted-foreground" role="status">
        {data.length} {data.length === 1 ? "card" : "cards"} found
      </p>
      <ul className={gridClass}>
        {visible.map((card, i) => (
          <li key={card.id}>
            <button
              type="button"
              onClick={() => onPick(card)}
              className="group flex w-full flex-col rounded-xl border border-border bg-card/40 p-2 text-left transition duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-glow-sm focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <img
                src={cardImageUrl(card.image, "low")}
                alt=""
                width={245}
                height={337}
                loading={i < 6 ? "eager" : "lazy"}
                className="aspect-[245/337] w-full rounded-lg bg-muted/40 object-contain"
              />
              <span className="mt-2 truncate text-sm font-medium text-foreground">{card.name}</span>
              <span className="truncate text-xs text-muted-foreground">{card.id}</span>
            </button>
          </li>
        ))}
      </ul>
      {data.length > shown && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => setShown((n) => n + PAGE_SIZE)}
          >
            Show more ({data.length - shown} left)
          </Button>
        </div>
      )}
    </div>
  );
}

function AddDialog({ card, onDone }: { card: CardResult; onDone: () => void }) {
  const { add } = useCollection();
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState<Condition>("NM");
  const [finish, setFinish] = useState<Finish>("normal");

  const save = () => {
    if (add(card, { quantity, condition, finish })) {
      toast.success(`Added ${quantity} × ${card.name}`, {
        description: `${condition} · ${finishLabel(finish)}`,
      });
      onDone();
    } else {
      toast.error("Couldn't save this card on your device.");
    }
  };

  return (
    <DialogContent className={dialogClass}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <img
          src={cardImageUrl(card.image, "low")}
          alt={card.name}
          width={245}
          height={337}
          className="aspect-[245/337] w-20 rounded-lg object-contain sm:w-28"
        />
        <DialogHeader className="min-w-0 pr-6 text-left">
          <DialogTitle className="truncate leading-tight">{card.name}</DialogTitle>
          <DialogDescription>{card.id}</DialogDescription>
        </DialogHeader>
      </div>

      <div className="grid gap-4">
        <Field label="Quantity">
          <QuantityStepper value={quantity} onChange={setQuantity} max={MAX_QUANTITY} />
        </Field>
        <Field label="Condition">
          <OptionPills
            label="Condition"
            options={CONDITIONS}
            value={condition}
            onChange={setCondition}
          />
        </Field>
        <Field label="Finish">
          <OptionPills label="Finish" options={FINISHES} value={finish} onChange={setFinish} />
        </Field>
      </div>

      <Button className="h-11 rounded-full text-base" onClick={save}>
        Add to Collection
      </Button>
    </DialogContent>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
      {children}
    </div>
  );
}
