import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

const pillBase =
  "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const pillOn = "border-primary bg-primary/15 text-primary";
const pillOff =
  "border-border bg-card/50 text-muted-foreground hover:border-primary/50 hover:text-foreground";

type Option<T extends string> = { id: T; label: string; name?: string };

export function OptionPills<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          title={o.name}
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={cn(pillBase, o.id === value ? pillOn : pillOff)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const stepClass =
  "inline-flex size-9 items-center justify-center rounded-full border border-border bg-card/50 text-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";

export function QuantityStepper({
  value,
  onChange,
  max,
}: {
  value: number;
  onChange: (value: number) => void;
  max: number;
}) {
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        className={stepClass}
      >
        <Minus className="size-4" />
      </button>
      <output
        aria-label="Quantity"
        className="min-w-10 text-center text-lg font-semibold text-foreground tabular-nums"
      >
        {value}
      </output>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={stepClass}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
