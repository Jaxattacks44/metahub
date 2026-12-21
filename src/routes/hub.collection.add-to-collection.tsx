import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Camera, Hash, ImageUp, Loader2, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
import { prioritizeCardsByNumber, scanCardName, type ScanProgress } from "@/lib/card-scan";
import { cardImageUrl, searchCards, type CardResult } from "@/lib/tcgdex";

const description = "Search real Pokémon cards and add them to your MetaHub collection.";
const PAGE_SIZE = 60;
const MIN_QUERY = 2;

const CONDITION_HELP: Record<Condition, string> = {
  NM: "Near Mint (like new)",
  LP: "Lightly Played (minor edge wear)",
  MP: "Moderately Played (noticeable wear)",
  HP: "Heavily Played (heavy wear/creases)",
  DMG: "Damaged (rips, bends, stains)",
};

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
  const [detectedNumber, setDetectedNumber] = useState("");
  const [scan, setScan] = useState<ScanState>({ kind: "idle" });
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const scanRunRef = useRef(0);
  const scanAbortRef = useRef<AbortController | null>(null);

  // Keep the search in the address bar shortly after the user stops typing.
  useEffect(() => {
    const next = text.trim();
    if (next === query) return;
    const timer = setTimeout(() => {
      void navigate({ to: ".", search: next ? { q: next } : {}, replace: true });
    }, 350);
    return () => clearTimeout(timer);
  }, [text, query, navigate]);

  useEffect(
    () => () => {
      scanRunRef.current += 1;
      scanAbortRef.current?.abort();
    },
    [],
  );

  const handleScanFile = async (file: File | undefined) => {
    if (!file) return;
    scanRunRef.current += 1;
    const runId = scanRunRef.current;
    scanAbortRef.current?.abort();
    const controller = new AbortController();
    scanAbortRef.current = controller;
    setDetectedNumber("");
    setScan({ kind: "scanning", progress: 2, status: "Preparing card photo..." });

    try {
      const result = await scanCardName(
        file,
        (update: ScanProgress) => {
          if (scanRunRef.current !== runId) return;
          setScan({ kind: "scanning", progress: update.progress, status: update.status });
        },
        controller.signal,
      );
      if (scanRunRef.current !== runId || controller.signal.aborted) return;
      if (!result.name) {
        setScan({
          kind: "error",
          message:
            "We couldn't read the card name. Try a clearer, straight-on photo, or type the name above and press Search.",
        });
        return;
      }
      setText(result.name);
      setDetectedNumber(result.cardNumber);
      void navigate({ to: ".", search: { q: result.name }, replace: true });
      setScan({ kind: "done", name: result.name, sure: result.sure });
    } catch (error) {
      if (scanRunRef.current !== runId || controller.signal.aborted) return;
      const message =
        error instanceof Error && /photo|image|browser/i.test(error.message)
          ? error.message
          : "The scanner couldn't read that photo. Check your connection and try again, or type the name above and press Search.";
      setScan({ kind: "error", message });
    } finally {
      if (scanAbortRef.current === controller) scanAbortRef.current = null;
    }
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void handleScanFile(file);
  };

  return (
    <CollectionPage
      title="Add to Collection"
      subtitle="Search for a Pokémon card, then pick it to save your copies."
    >
      <div className="mt-6 max-w-2xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form
            role="search"
            className="relative min-w-0 flex-1"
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
              className="h-12 w-full rounded-full border border-border bg-card/60 pr-24 pl-11 text-base text-foreground backdrop-blur-md transition-colors placeholder:text-muted-foreground focus-visible:border-primary/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40"
            />
            <Button
              type="submit"
              data-testid="search-cards-button"
              className="absolute top-1/2 right-1.5 h-9 -translate-y-1/2 rounded-full px-3 text-xs"
            >
              Search
            </Button>
          </form>

          <div className="flex items-center gap-2 sm:shrink-0">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              aria-label="Take a photo of a card to scan"
              data-testid="scan-camera-input"
              tabIndex={-1}
              onChange={handleFileInput}
            />
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Upload a card photo to scan"
              data-testid="scan-upload-input"
              tabIndex={-1}
              onChange={handleFileInput}
            />
            <Button
              type="button"
              data-testid="scan-card-button"
              className="h-12 flex-1 rounded-full px-5 text-base shadow-glow-sm sm:flex-none"
              onClick={() => cameraInputRef.current?.click()}
              disabled={scan.kind === "scanning"}
            >
              {scan.kind === "scanning" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Camera className="size-4" />
              )}
              {scan.kind === "scanning" ? "Scanning..." : "Scan Card"}
            </Button>
            <Button
              type="button"
              variant="outline"
              data-testid="upload-card-button"
              className="h-12 rounded-full px-4"
              onClick={() => uploadInputRef.current?.click()}
              disabled={scan.kind === "scanning"}
            >
              <ImageUp className="size-4" />
              Upload
            </Button>
          </div>
        </div>

        {detectedNumber && (
          <div className="mt-3 flex">
            <span
              data-testid="detected-card-number"
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-xs font-medium text-primary backdrop-blur-md"
            >
              <Hash className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Detected #{detectedNumber}</span>
              <button
                type="button"
                aria-label="Clear detected card number"
                onClick={() => setDetectedNumber("")}
                className="-mr-1 ml-0.5 inline-flex size-5 items-center justify-center rounded-full transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </span>
          </div>
        )}

        {scan.kind !== "idle" && <ScanStatus state={scan} />}
      </div>

      <div className="mt-6 flex-1">
        {query.length < MIN_QUERY ? (
          <Hint>
            {query.length === 0
              ? "Type a card name to see real cards with their artwork."
              : "Keep typing — enter at least 2 letters."}
          </Hint>
        ) : (
          <Results
            key={query}
            query={query}
            cardNumber={detectedNumber}
            onPick={setSelected}
          />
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

type ScanState =
  | { kind: "idle" }
  | { kind: "scanning"; progress: number; status: string }
  | { kind: "done"; name: string; sure: boolean }
  | { kind: "error"; message: string };

function ScanStatus({ state }: { state: Exclude<ScanState, { kind: "idle" }> }) {
  if (state.kind === "scanning") {
    return (
      <div
        className="mt-4 rounded-2xl border border-primary/25 bg-card/50 p-4 backdrop-blur-md"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2 font-medium text-foreground">
            <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
            {state.status}
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">{state.progress}%</span>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Card scan progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={state.progress}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${Math.max(4, state.progress)}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Reading the top name strip and checking the bottom corners for a card number.
        </p>
      </div>
    );
  }

  if (state.kind === "done") {
    return (
      <div
        className="mt-4 rounded-2xl border border-primary/25 bg-card/50 p-4 backdrop-blur-md"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm text-foreground">
          {state.sure ? (
            <>
              Detected <strong className="font-semibold text-primary">{state.name}</strong> —
              showing matching cards below.
            </>
          ) : (
            <>
              Best guess: <strong className="font-semibold text-primary">{state.name}</strong>.
              Check the name above, edit it if needed, then press Search.
            </>
          )}
        </p>
        {state.sure && (
          <p className="mt-1 text-xs text-muted-foreground">
            Not quite right? Edit the name above and press Search.
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className="mt-4 rounded-2xl border border-dashed border-border bg-card/40 p-4"
      role="alert"
    >
      <p className="text-sm text-muted-foreground">{state.message}</p>
    </div>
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

function Results({
  query,
  cardNumber,
  onPick,
}: {
  query: string;
  cardNumber: string;
  onPick: (card: CardResult) => void;
}) {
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

  const ordered = prioritizeCardsByNumber(data, cardNumber);
  const visible = ordered.slice(0, shown);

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
  const [showConditionHelp, setShowConditionHelp] = useState(false);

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
        <Field
          label="Condition"
          action={
            <button
              type="button"
              data-testid="condition-help-toggle"
              aria-label={showConditionHelp ? "Hide condition guide" : "Show condition guide"}
              aria-expanded={showConditionHelp}
              aria-controls="condition-help"
              onClick={() => setShowConditionHelp((open) => !open)}
              className="inline-flex size-5 items-center justify-center rounded-full border border-border bg-card/60 text-[11px] leading-none font-bold text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              ?
            </button>
          }
        >
          <OptionPills
            label="Condition"
            options={CONDITIONS}
            value={condition}
            onChange={setCondition}
          />
          <p className="text-xs text-muted-foreground">
            {condition} = {CONDITION_HELP[condition]}
          </p>
          {showConditionHelp && (
            <dl
              id="condition-help"
              data-testid="condition-help"
              className="grid gap-1.5 rounded-xl border border-border bg-card/50 px-3 py-2.5 text-xs"
            >
              {CONDITIONS.map((option) => (
                <div key={option.id} className="flex gap-2">
                  <dt className="w-9 shrink-0 font-semibold text-foreground">{option.id}</dt>
                  <dd className="text-muted-foreground">{CONDITION_HELP[option.id]}</dd>
                </div>
              ))}
            </dl>
          )}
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

function Field({
  label,
  children,
  action,
}: {
  label: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          {label}
        </span>
        {action}
      </div>
      {children}
    </div>
  );
}
