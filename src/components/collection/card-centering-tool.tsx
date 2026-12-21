import {
  Award,
  Camera,
  Image as ImageIcon,
  ImagePlus,
  Lock,
  RotateCcw,
  Sparkles,
  Unlock,
  Upload,
  ZoomIn,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { toast } from "sonner";

import { CollectionPage } from "@/components/collection/collection-page";
import { OptionPills } from "@/components/collection/controls";
import { Slider } from "@/components/ui/slider";
import {
  CARD_PRESETS,
  GUIDE_META,
  MIN_GUIDE_GAP,
  centeringRatios,
  clampGuidePosition,
  createSampleCardDataUrl,
  freshGuides,
  gradeByCompany,
  guideMeta,
  isOuterGuide,
  type CardSide,
  type CompanyGradeTier,
  type GuideKey,
  type GuidePositions,
} from "@/lib/centering";
import { cn } from "@/lib/utils";

const SIDE_OPTIONS = [
  { id: "front", label: "Front", name: "Front ratio preset (63 : 88)" },
  { id: "back", label: "Back", name: "Back ratio preset (60 : 84)" },
] as const satisfies readonly { id: CardSide; label: string; name: string }[];

const primaryPill =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-primary/60 bg-primary/15 px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/25 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";
const secondaryPill =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-card/50 px-4 text-sm font-medium text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";

type LoadedImage = {
  id: number;
  url: string;
  name: string;
  isSample: boolean;
};

type DragState = {
  key: GuideKey;
  pointerId: number;
  offset: number;
};

function companyTone(tier: CompanyGradeTier): string {
  if (tier === "top") return "border-primary/70 bg-primary/20 text-primary shadow-glow-sm";
  if (tier === "premium") return "border-primary/45 bg-primary/10 text-primary";
  if (tier === "mid") return "border-amber-300/40 bg-amber-300/10 text-amber-200";
  if (tier === "low") return "border-amber-400/40 bg-amber-400/10 text-amber-300";
  return "border-rose-400/45 bg-rose-400/10 text-rose-300";
}

function RatioMeter({
  label,
  firstLabel,
  secondLabel,
  first,
  second,
}: {
  label: string;
  firstLabel: string;
  secondLabel: string;
  first: number;
  second: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">
          {label} <span className="text-xs">({firstLabel} / {secondLabel})</span>
        </span>
        <span className="text-lg font-semibold text-foreground tabular-nums">
          {first}% / {second}%
        </span>
      </div>
      <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <span className="bg-primary" style={{ width: `${first}%` }} />
        <span className="bg-slate-400/75" style={{ width: `${second}%` }} />
      </div>
    </div>
  );
}

export function CardCenteringTool() {
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [side, setSide] = useState<CardSide>("front");
  const [guides, setGuides] = useState<GuidePositions>(() => freshGuides());
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [outerLocked, setOuterLocked] = useState(false);
  const [activeGuide, setActiveGuide] = useState<GuideKey | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [calculatedImageId, setCalculatedImageId] = useState<number | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const nextImageIdRef = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const guidesRef = useRef(guides);

  const preset = CARD_PRESETS[side];
  const ratios = useMemo(() => centeringRatios(guides), [guides]);
  const companyGrades = useMemo(() => gradeByCompany(ratios, side), [ratios, side]);
  const worstSide = useMemo(
    () => Math.max(ratios.left, ratios.right, ratios.top, ratios.bottom),
    [ratios],
  );
  const isCalculated = image !== null && calculatedImageId === image.id;

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );

  function clearObjectUrl() {
    if (!objectUrlRef.current) return;
    URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
  }

  function applyGuides(next: GuidePositions) {
    guidesRef.current = next;
    setGuides(next);
  }

  function resetPlacement() {
    dragRef.current = null;
    applyGuides(freshGuides());
    setActiveGuide(null);
    setCalculatedImageId(null);
  }

  function resetAll() {
    setZoom(100);
    setRotation(0);
    resetPlacement();
  }

  function loadImageFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file to measure.");
      return;
    }
    clearObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setImage({ id: ++nextImageIdRef.current, url, name: file.name, isSample: false });
    resetAll();
  }

  function loadSampleCard() {
    clearObjectUrl();
    setImage({
      id: ++nextImageIdRef.current,
      url: createSampleCardDataUrl(),
      name: "Sample Card",
      isSample: true,
    });
    resetAll();
  }

  function handleSideChange(next: CardSide) {
    setSide(next);
  }

  function pointerPercent(clientX: number, clientY: number, axis: "x" | "y"): number | null {
    const rect = workspaceRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const raw =
      axis === "x" ? ((clientX - rect.left) / rect.width) * 100 : ((clientY - rect.top) / rect.height) * 100;
    return Number.isFinite(raw) ? raw : null;
  }

  function handlePointerDown(key: GuideKey) {
    return (event: ReactPointerEvent<HTMLDivElement>) => {
      if (isOuterGuide(key) && outerLocked) return;
      event.preventDefault();
      event.stopPropagation();
      const meta = guideMeta(key);
      const pointer = pointerPercent(event.clientX, event.clientY, meta.axis);
      if (pointer === null) return;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture can be unavailable in older browsers; event handlers still work.
      }
      event.currentTarget.focus({ preventScroll: true });
      dragRef.current = {
        key,
        pointerId: event.pointerId,
        offset: guides[key] - pointer,
      };
      setActiveGuide(key);
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const meta = guideMeta(drag.key);
    const pointer = pointerPercent(event.clientX, event.clientY, meta.axis);
    if (pointer === null) return;
    const current = guidesRef.current;
    const next = clampGuidePosition(current, drag.key, pointer + drag.offset);
    if (next[drag.key] === current[drag.key]) return;
    applyGuides(next);
    if (image) setCalculatedImageId(image.id);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if capture was not set.
    }
    dragRef.current = null;
    setActiveGuide(null);
  }

  function handleKeyDown(key: GuideKey) {
    return (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (isOuterGuide(key) && outerLocked) return;
      let delta = 0;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") delta = -0.5;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") delta = 0.5;
      if (delta === 0) return;
      event.preventDefault();
      if (event.shiftKey) delta *= 4;
      const current = guidesRef.current;
      const next = clampGuidePosition(current, key, current[key] + delta);
      if (next[key] === current[key]) return;
      applyGuides(next);
      if (image) setCalculatedImageId(image.id);
    };
  }

  function handleDragEnter(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(true);
  }

  function handleDragOver(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragActive(true);
  }

  function handleDragLeave(event: ReactDragEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragActive(false);
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    const files = Array.from(event.dataTransfer.files);
    const imageFile = files.find((file) => file.type.startsWith("image/")) ?? files[0];
    if (!imageFile) {
      toast.error("Drop an image file to measure a card.");
      return;
    }
    loadImageFile(imageFile);
  }

  const guideNodes = GUIDE_META.map((meta) => {
    const vertical = meta.axis === "x";
    const isOuter = meta.layer === "outer";
    const locked = isOuter && outerLocked;
    const value = guides[meta.key];
    const active = activeGuide === meta.key;

    return (
      <div
        key={meta.key}
        role="slider"
        aria-label={meta.label}
        aria-orientation={vertical ? "vertical" : "horizontal"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        aria-valuetext={`${Math.round(value)} percent`}
        aria-disabled={locked || undefined}
        tabIndex={0}
        onPointerDown={handlePointerDown(meta.key)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown(meta.key)}
        className={cn(
          "group absolute touch-none select-none outline-hidden",
          vertical ? "top-0 bottom-0 w-7 -translate-x-1/2" : "left-0 right-0 h-7 -translate-y-1/2",
          locked ? "cursor-not-allowed" : vertical ? "cursor-col-resize" : "cursor-row-resize",
          active ? "z-40" : isOuter ? "z-20" : "z-30",
        )}
        style={vertical ? { left: `${value}%` } : { top: `${value}%` }}
      >
        {isOuter ? (
          vertical ? (
            <span
              className={cn(
                "pointer-events-none absolute inset-y-0 left-1/2 w-0 -translate-x-1/2 border-l-2 border-dashed border-slate-100/85",
                locked && "opacity-60",
              )}
            />
          ) : (
            <span
              className={cn(
                "pointer-events-none absolute inset-x-0 top-1/2 h-0 -translate-y-1/2 border-t-2 border-dashed border-slate-100/85",
                locked && "opacity-60",
              )}
            />
          )
        ) : vertical ? (
          <span className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-primary shadow-glow-sm" />
        ) : (
          <span className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-primary shadow-glow-sm" />
        )}

        <span
          className={cn(
            "pointer-events-none absolute flex items-center justify-center rounded-full border shadow-sm transition-transform group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-ring",
            vertical ? "top-2 left-1/2 h-7 w-4 -translate-x-1/2" : "top-1/2 left-2 h-4 w-7 -translate-y-1/2",
            isOuter
              ? "border-slate-100/70 bg-slate-900/90 text-slate-100"
              : "border-primary/80 bg-primary/20 text-primary",
          )}
        >
          {locked ? (
            <Lock className="size-2.5" />
          ) : (
            <span
              className={cn(
                "rounded-full",
                vertical ? "h-3 w-1" : "h-1 w-3",
                isOuter ? "bg-slate-100/80" : "bg-primary",
              )}
            />
          )}
        </span>
      </div>
    );
  });

  const rotationLabel = `${rotation > 0 ? "+" : ""}${rotation.toFixed(rotation % 1 === 0 ? 0 : 1)}°`;

  return (
    <CollectionPage
      title="Center Card"
      subtitle="Upload a card photo, align the outer edge and inner border guides, and read the centering estimate live."
    >
      <div className="mt-6 space-y-5">
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Upload a card photo"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) loadImageFile(file);
            event.currentTarget.value = "";
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          aria-label="Take a card photo"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) loadImageFile(file);
            event.currentTarget.value = "";
          }}
        />

        <section className="glass-panel rounded-3xl p-4 sm:p-5" aria-label="Image controls">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                <ImageIcon className="size-3.5" />
                Card image
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className={primaryPill}
                >
                  <Upload className="size-4" />
                  Upload photo
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className={secondaryPill}
                >
                  <Camera className="size-4" />
                  Take photo
                </button>
                <button type="button" onClick={loadSampleCard} className={secondaryPill}>
                  <Sparkles className="size-4" />
                  Load Sample Card
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Drag and drop a photo onto the measuring frame, or choose an image from your device.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 xl:w-[31rem]">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <ZoomIn className="size-3.5" />
                      Zoom
                    </span>
                    <output className="font-medium text-foreground tabular-nums">{zoom}%</output>
                  </div>
                  <Slider
                    aria-label="Zoom"
                    min={50}
                    max={250}
                    step={1}
                    value={[zoom]}
                    disabled={!image}
                    onValueChange={(values) => {
                      const nextZoom = values[0] ?? 100;
                      if (nextZoom !== zoom) setCalculatedImageId(null);
                      setZoom(nextZoom);
                    }}
                  />
                </div>
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">Rotate</span>
                    <output className="font-medium text-foreground tabular-nums">{rotationLabel}</output>
                  </div>
                  <Slider
                    aria-label="Rotate tilt"
                    min={-15}
                    max={15}
                    step={0.5}
                    value={[rotation]}
                    disabled={!image}
                    onValueChange={(values) => {
                      const nextRotation = values[0] ?? 0;
                      if (nextRotation !== rotation) setCalculatedImageId(null);
                      setRotation(nextRotation);
                    }}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetAll}
                  className={cn(secondaryPill, "h-9 px-3.5")}
                  title="Reset zoom, tilt, and guide positions"
                >
                  <RotateCcw className="size-4" />
                  Reset
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]">
          <section className="glass-panel rounded-3xl p-4 sm:p-6" aria-label="Card alignment workspace">
            <div className="mx-auto w-full max-w-[27rem]">
              <div className="mb-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-primary shadow-glow-sm" />
                  <span className="truncate">{image ? image.name : "No image loaded"}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {preset.label} · {preset.ratioLabel}
                </span>
              </div>

              <div
                ref={workspaceRef}
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "relative w-full overflow-hidden rounded-2xl border bg-slate-950/70 shadow-[inset_0_2px_30px_rgba(2,6,23,0.55)] transition-colors",
                  dragActive ? "border-primary ring-2 ring-primary/50" : "border-border/80",
                )}
                style={{ aspectRatio: preset.cssAspect }}
              >
                {image ? (
                  <>
                    <img
                      src={image.url}
                      alt={image.isSample ? "Sample card preview" : `${image.name} preview`}
                      draggable={false}
                      onError={() => toast.error("That image could not be displayed. Try another photo.")}
                      className="pointer-events-none absolute inset-0 h-full w-full origin-center object-contain select-none"
                      style={{ transform: `scale(${zoom / 100}) rotate(${rotation}deg)` }}
                    />
                    <div className="absolute inset-0">{guideNodes}</div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="rounded-2xl border border-primary/30 bg-primary/10 p-3 text-primary">
                      <ImagePlus className="size-6" />
                    </span>
                    <span className="text-base font-medium text-foreground">
                      Drop a card photo here
                    </span>
                    <span className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                      Click to upload, or use “Load Sample Card” above to test the guides immediately.
                    </span>
                  </button>
                )}

                {dragActive && (
                  <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-primary/10 backdrop-blur-[1px]">
                    <span className="rounded-full border border-primary/60 bg-background/90 px-3.5 py-1.5 text-xs font-medium text-primary">
                      Drop image to load
                    </span>
                  </div>
                )}
              </div>

              <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground italic">
                For accurate results, photograph a trading card flat, straight-on, with all four
                edges visible.
              </p>
              <p className="mt-1 text-center text-xs text-muted-foreground">
                Drag any line or handle to align it. Fine-tune with the arrow keys when a guide is
                focused.
              </p>
            </div>
          </section>

          <section
            className="glass-panel rounded-3xl p-5 sm:p-6"
            aria-label="Centering measurements"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                  Live centering
                </p>
                <h2 className="mt-1 text-xl font-semibold text-foreground">Centering ratios</h2>
              </div>
              <span className="rounded-full border border-border/80 bg-card/50 px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums">
                {preset.label} · {preset.ratioLabel}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <RatioMeter
                label="Left / Right ratio"
                firstLabel="Left"
                secondLabel="Right"
                first={ratios.left}
                second={ratios.right}
              />
              <RatioMeter
                label="Top / Bottom ratio"
                firstLabel="Top"
                secondLabel="Bottom"
                first={ratios.top}
                second={ratios.bottom}
              />
            </div>

            <div className="mt-5 rounded-2xl border border-border/80 bg-background/45 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                  Grading estimate
                </p>
                <span className="text-xs text-muted-foreground tabular-nums">
                  Worst side {isCalculated ? `${worstSide}%` : "—"}
                </span>
              </div>
              <div
                className={cn(
                  "mt-3 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold",
                  isCalculated
                    ? "border-primary/45 bg-primary/10 text-primary"
                    : "border-border bg-card/50 text-muted-foreground",
                )}
              >
                <Award className="size-4 shrink-0" />
                <span>{isCalculated ? "Centering calculated" : "—"}</span>
              </div>
              {!isCalculated && (
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Align the outer &amp; inner lines to your card&apos;s borders to calculate grade
                </p>
              )}
              <button
                type="button"
                disabled={!image}
                onClick={() => {
                  if (image) setCalculatedImageId(image.id);
                }}
                className={cn(primaryPill, "mt-3 h-9 px-3.5")}
              >
                <Award className="size-4" />
                Calculate Grade
              </button>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Estimates use the worst side of the left/right and top/bottom ratios.
              </p>
            </div>

            {isCalculated && (
              <div className="mt-5 rounded-2xl border border-border/80 bg-background/45 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                    Grading company comparison
                  </p>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {preset.label} · worst {worstSide}%
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {companyGrades.map((company) => (
                    <div
                      key={company.id}
                      className="flex min-w-0 flex-col items-center rounded-xl border border-border/70 bg-card/35 px-2 py-3 text-center"
                    >
                      <span className="text-sm font-semibold text-foreground">{company.name}</span>
                      {company.subtitle && (
                        <span className="text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase">
                          {company.subtitle}
                        </span>
                      )}
                      <span
                        className={cn(
                          "mt-2 flex min-h-14 w-full items-center justify-center rounded-lg border px-1.5 py-2 text-[0.7rem] leading-tight font-semibold",
                          companyTone(company.tier),
                        )}
                      >
                        {company.grade}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Official grades also depend on corners, edges, and surface—not just centering.
                </p>
              </div>
            )}

            <div className="mt-5 space-y-4 border-t border-border/70 pt-5">
              <div>
                <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                  Card side ratio preset
                </p>
                <OptionPills
                  label="Card side ratio preset"
                  options={SIDE_OPTIONS}
                  value={side}
                  onChange={handleSideChange}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={outerLocked}
                  onClick={() => setOuterLocked((value) => !value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    outerLocked
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-card/50 text-muted-foreground hover:border-primary/50 hover:text-foreground",
                  )}
                >
                  {outerLocked ? <Lock className="size-4" /> : <Unlock className="size-4" />}
                  {outerLocked ? "Outer lines locked" : "Lock outer lines"}
                </button>
                <span className="text-xs text-muted-foreground">
                  Inner guides stay movable.
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-border/70 pt-5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="h-0 w-6 shrink-0 border-t-2 border-dashed border-slate-100/85" />
                Outer edge guides (dashed)
              </div>
              <div className="flex items-center gap-2">
                <span className="h-0.5 w-6 shrink-0 bg-primary shadow-glow-sm" />
                Inner border guides (accent)
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Ratios are an estimate based on manual line placement and do not guarantee an official
              grade.
            </p>
          </section>
        </div>
      </div>
    </CollectionPage>
  );
}
