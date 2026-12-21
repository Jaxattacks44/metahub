import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  CircleDot,
  Coins,
  Droplets,
  Flame,
  HeartPulse,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Shuffle,
  SkipForward,
  Sparkles,
  Swords,
  Trophy,
  User,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { BattlePage } from "@/components/battle/battle-page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useBattleAssistant } from "@/hooks/use-battle-assistant";
import {
  CONDITIONS,
  DEFAULT_MATCH_STATE,
  FLIP_HISTORY_LIMIT,
  MAX_HP,
  adjustDamage,
  advanceTurn,
  changeTurn,
  clearConditions,
  createMatchState,
  flipCoin,
  prizeCounts,
  recordCoinFlip,
  remainingHp,
  resetDamage,
  setHpMode,
  setMaxHp,
  setTurnSide,
  toggleAction,
  toggleCondition,
  togglePrize,
  type ActionKey,
  type ConditionId,
  type HpMode,
  type PrizeOwner,
  type PrizeStatus,
  type TurnSide,
} from "@/lib/battle-assistant";
import { cn } from "@/lib/utils";

const panelClass = "rounded-2xl border border-border bg-card/50 p-4 sm:p-5";

const CONDITION_STYLES: Record<ConditionId, string> = {
  burn: "border-orange-400/70 bg-orange-500/15 text-orange-200 shadow-[0_0_18px_-4px_rgba(251,146,60,0.85)]",
  poison:
    "border-fuchsia-400/70 bg-fuchsia-500/15 text-fuchsia-200 shadow-[0_0_18px_-4px_rgba(232,121,249,0.85)]",
  asleep: "border-sky-400/70 bg-sky-500/15 text-sky-200 shadow-[0_0_18px_-4px_rgba(56,189,248,0.85)]",
  paralyzed:
    "border-amber-300/80 bg-amber-400/15 text-amber-100 shadow-[0_0_18px_-4px_rgba(251,191,36,0.85)]",
  confused:
    "border-violet-400/70 bg-violet-500/15 text-violet-200 shadow-[0_0_18px_-4px_rgba(167,139,250,0.85)]",
};

const CONDITION_ICONS: Record<ConditionId, typeof Flame> = {
  burn: Flame,
  poison: Droplets,
  asleep: Moon,
  paralyzed: Zap,
  confused: Sparkles,
};

const ACTION_CHIPS: { key: ActionKey; label: string; icon: typeof BookOpen }[] = [
  { key: "supporter", label: "Supporter Used", icon: BookOpen },
  { key: "energy", label: "Energy Attached", icon: Zap },
  { key: "retreated", label: "Retreated", icon: Shuffle },
];

const HP_MODE_OPTIONS: { value: HpMode; label: string }[] = [
  { value: "damage", label: "Damage Taken" },
  { value: "remaining", label: "Remaining HP" },
];

const QUICK_DAMAGE = [10, 30, 50, -10, -50] as const;
const COIN_FLIP_MS = 650;
const TURN_FLASH_MS = 680;
const TURN_BANNER_MS = 640;
const CHECKUP_TOAST_MS = 3200;
const NO_CHECKUP_MESSAGE = "Checkup: no active Special Conditions.";

function MaxHpField({
  value,
  onCommit,
}: {
  value: number;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number.parseInt(draft, 10);
    if (Number.isFinite(parsed)) {
      onCommit(parsed);
    } else {
      setDraft(String(value));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
  };

  return (
    <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <span className="uppercase tracking-[0.16em]">Max HP</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_HP}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className="h-10 w-20 rounded-xl border border-border bg-background/70 px-3 text-center text-sm font-semibold text-foreground tabular-nums transition focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      />
    </label>
  );
}

function PrizeTracker({
  owner,
  title,
  prizes,
  compact = false,
  onToggle,
}: {
  owner: PrizeOwner;
  title: string;
  prizes: PrizeStatus[];
  compact?: boolean;
  onToggle: (owner: PrizeOwner, index: number) => void;
}) {
  const counts = prizeCounts(prizes);

  return (
    <div className="rounded-xl border border-border/80 bg-background/35 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          {counts.taken} / {prizes.length} taken
        </span>
      </div>
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {prizes.map((status, index) => {
          const isTaken = status === "taken";
          return (
            <button
              key={index}
              type="button"
              aria-pressed={isTaken}
              aria-label={`${title} slot ${index + 1}: ${isTaken ? "Taken" : "Remaining"}`}
              onClick={() => onToggle(owner, index)}
              className={cn(
                "group relative flex items-center justify-center rounded-lg border transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                compact ? "h-12" : "aspect-[3/4] min-h-16",
                isTaken
                  ? "border-dashed border-border bg-muted/30 text-muted-foreground opacity-55 hover:opacity-80"
                  : "border-primary/45 bg-gradient-to-br from-primary/25 via-card to-card text-primary shadow-glow-sm hover:-translate-y-0.5 hover:border-primary/80",
              )}
            >
              {isTaken ? (
                <Check className={compact ? "size-4" : "size-5"} aria-hidden="true" />
              ) : (
                <CircleDot className={compact ? "size-4" : "size-5"} aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BattleAssistant() {
  const { match, update, updateWithResult } = useBattleAssistant();
  const state = match ?? DEFAULT_MATCH_STATE;

  const [flipping, setFlipping] = useState(false);
  const [turnPulse, setTurnPulse] = useState<{ key: number; side: TurnSide } | null>(null);
  const [turnBanner, setTurnBanner] = useState<{ key: number; side: TurnSide } | null>(null);
  const [checkupToast, setCheckupToast] = useState<{ key: number; messages: string[] } | null>(
    null,
  );
  const [checkupLog, setCheckupLog] = useState<{
    key: number;
    turn: number;
    messages: string[];
  } | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const turnPulseTimerRef = useRef<number | null>(null);
  const turnBannerTimerRef = useRef<number | null>(null);
  const checkupToastTimerRef = useRef<number | null>(null);
  const animationKeyRef = useRef(0);

  useEffect(() => {
    return () => {
      for (const timerRef of [
        flipTimerRef,
        turnPulseTimerRef,
        turnBannerTimerRef,
        checkupToastTimerRef,
      ]) {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
      }
    };
  }, []);

  const change = (updater: Parameters<typeof update>[0]) => {
    update(updater);
  };

  const activeRemaining = remainingHp(state);
  const activeValue = state.hpMode === "damage" ? state.damage : activeRemaining;
  const hpRatio = state.maxHp > 0 ? activeRemaining / state.maxHp : 0;
  const hpTone =
    activeRemaining <= 0
      ? { value: "text-rose-300", bar: "bg-rose-500" }
      : hpRatio <= 0.3
        ? { value: "text-rose-300", bar: "bg-rose-500" }
        : hpRatio <= 0.5
          ? { value: "text-amber-300", bar: "bg-amber-400" }
          : { value: "text-primary", bar: "bg-primary" };
  const hpPercent = state.maxHp > 0 ? Math.round((activeRemaining / state.maxHp) * 100) : 0;

  const lastFlip = state.coinHistory[0];
  const flipLabel = flipping
    ? "Flipping…"
    : lastFlip
      ? lastFlip.toUpperCase()
      : "Ready to flip";

  const handleFlip = () => {
    if (flipping) return;
    const result = flipCoin(Math.random);
    change((current) => recordCoinFlip(current, result));
    setFlipping(true);
    flipTimerRef.current = window.setTimeout(() => {
      setFlipping(false);
      flipTimerRef.current = null;
    }, COIN_FLIP_MS);
  };

  const clearTurnFeedbackTimers = () => {
    if (turnPulseTimerRef.current !== null) {
      window.clearTimeout(turnPulseTimerRef.current);
      turnPulseTimerRef.current = null;
    }
    if (turnBannerTimerRef.current !== null) {
      window.clearTimeout(turnBannerTimerRef.current);
      turnBannerTimerRef.current = null;
    }
    if (checkupToastTimerRef.current !== null) {
      window.clearTimeout(checkupToastTimerRef.current);
      checkupToastTimerRef.current = null;
    }
  };

  const handleAdvanceTurn = () => {
    const outcome = updateWithResult((current) => {
      const result = advanceTurn(current, Math.random);
      return { state: result.state, result };
    });
    const key = animationKeyRef.current + 1;
    animationKeyRef.current = key;
    const messages = outcome.messages.length > 0 ? outcome.messages : [NO_CHECKUP_MESSAGE];

    clearTurnFeedbackTimers();
    setTurnPulse({ key, side: outcome.toSide });
    setTurnBanner({ key, side: outcome.toSide });
    setCheckupToast({ key, messages });
    setCheckupLog({ key, turn: outcome.state.turn, messages });

    turnPulseTimerRef.current = window.setTimeout(() => {
      setTurnPulse(null);
      turnPulseTimerRef.current = null;
    }, TURN_FLASH_MS);

    turnBannerTimerRef.current = window.setTimeout(() => {
      setTurnBanner(null);
      turnBannerTimerRef.current = null;
    }, TURN_BANNER_MS);

    checkupToastTimerRef.current = window.setTimeout(() => {
      setCheckupToast(null);
      checkupToastTimerRef.current = null;
    }, CHECKUP_TOAST_MS);
  };

  const handleNewMatch = () => {
    change(() => createMatchState());
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
      setFlipping(false);
    }
    clearTurnFeedbackTimers();
    setTurnPulse(null);
    setTurnBanner(null);
    setCheckupToast(null);
    setCheckupLog(null);
  };

  const handleTogglePrize = (owner: PrizeOwner, index: number) => {
    change((current) => togglePrize(current, owner, index));
  };

  return (
    <BattlePage
      title="Battle Assistant"
      subtitle="Keep HP, conditions, turns, flips, and prizes in sync during a live tabletop match."
      aside={
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2 text-sm font-medium text-destructive transition hover:bg-destructive/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              New Match
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>Start a new match?</AlertDialogTitle>
              <AlertDialogDescription>
                This clears HP, damage, conditions, the turn counter, once-per-turn actions, coin
                flip history, checkup log, and all prize cards for both players.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleNewMatch}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Reset Match
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      }
    >
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className={panelClass} aria-labelledby="active-pokemon-heading">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="active-pokemon-heading"
                className="flex items-center gap-2 text-base font-semibold text-foreground"
              >
                <HeartPulse className="size-4 text-primary" aria-hidden="true" />
                Active Pokémon
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Track damage taken or remaining HP and heal with one tap.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
              <span className="size-1.5 rounded-full bg-primary shadow-glow-sm" />
              Auto-saved
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="HP tracking mode"
              className="grid w-full grid-cols-2 rounded-xl border border-border bg-background/45 p-1 sm:w-auto"
            >
              {HP_MODE_OPTIONS.map((option) => {
                const active = state.hpMode === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => change((current) => setHpMode(current, option.value))}
                    className={cn(
                      "min-h-9 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm",
                      active
                        ? "bg-primary/15 text-primary shadow-glow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <MaxHpField
              value={state.maxHp}
              onCommit={(next) => change((current) => setMaxHp(current, next))}
            />
          </div>

          <div className="mt-4 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background/70 to-background p-4 sm:p-5">
            <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
              {state.hpMode === "damage" ? "Damage Taken" : "Remaining HP"}
            </p>
            <div className="mt-1 flex items-end gap-2">
              <span
                data-testid="hp-value"
                className={cn(
                  "text-6xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl",
                  hpTone.value,
                )}
              >
                {activeValue}
              </span>
              <span className="pb-1 text-sm text-muted-foreground tabular-nums">
                / {state.maxHp} HP
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {state.hpMode === "damage"
                ? `${activeRemaining} HP remaining`
                : `${state.damage} damage taken`}
            </p>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-background/80"
              role="progressbar"
              aria-label="Remaining HP"
              aria-valuemin={0}
              aria-valuemax={state.maxHp}
              aria-valuenow={activeRemaining}
            >
              <div
                className={cn("h-full rounded-full transition-all duration-300", hpTone.bar)}
                style={{ width: `${Math.max(0, Math.min(100, hpPercent))}%` }}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {QUICK_DAMAGE.map((delta) => (
              <button
                key={delta}
                type="button"
                title={delta > 0 ? `Add ${delta} damage` : `Remove ${Math.abs(delta)} damage`}
                onClick={() => change((current) => adjustDamage(current, delta))}
                className={cn(
                  "min-h-11 rounded-xl border px-2.5 py-2 text-sm font-semibold tabular-nums transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  delta > 0
                    ? "border-primary/45 bg-primary/10 text-primary hover:border-primary/75 hover:bg-primary/15"
                    : "border-border bg-background/40 text-foreground hover:border-primary/45 hover:bg-card",
                )}
              >
                {delta > 0 ? `+${delta}` : String(delta)}
              </button>
            ))}
            <button
              type="button"
              title="Reset damage to zero"
              onClick={() => change((current) => resetDamage(current))}
              className="min-h-11 rounded-xl border border-border bg-background/40 px-2.5 py-2 text-sm font-semibold text-muted-foreground transition hover:border-primary/45 hover:bg-card hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Reset
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Quick buttons add or remove damage; − heals.
          </p>
        </section>

        <section className={panelClass} aria-labelledby="conditions-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="conditions-heading"
                className="flex items-center gap-2 text-base font-semibold text-foreground"
              >
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                Special Conditions
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Toggle active statuses on the Active Pokémon.
              </p>
            </div>
            <button
              type="button"
              onClick={() => change((current) => clearConditions(current))}
              disabled={state.conditions.length === 0}
              className="min-h-9 rounded-xl border border-border bg-background/40 px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary/45 hover:bg-card disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Clear Conditions
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {CONDITIONS.map((condition) => {
              const Icon = CONDITION_ICONS[condition.id];
              const active = state.conditions.includes(condition.id);
              return (
                <button
                  key={condition.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => change((current) => toggleCondition(current, condition.id))}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? CONDITION_STYLES[condition.id]
                      : "border-border bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{condition.label}</span>
                  {active && (
                    <span className="ml-auto size-1.5 shrink-0 rounded-full bg-current shadow-[0_0_8px_currentColor]" />
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Active conditions glow in their own color for a quick tabletop read.
          </p>

          {checkupLog && (
            <div
              data-testid="checkup-log"
              className="mt-4 rounded-xl border border-primary/25 bg-background/40 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-primary uppercase">
                  <HeartPulse className="size-3.5" aria-hidden="true" />
                  Checkup log
                </p>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  Turn {checkupLog.turn}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {checkupLog.messages.map((message, index) => (
                  <li
                    key={`${checkupLog.key}-${index}`}
                    className="flex items-start gap-2 text-xs text-foreground/85"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary shadow-glow-sm"
                    />
                    <span>{message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className={panelClass} aria-labelledby="turn-heading">
          <h2
            id="turn-heading"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <Swords className="size-4 text-primary" aria-hidden="true" />
            Turn Counter &amp; Abilities
          </h2>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 p-3">
            <button
              type="button"
              aria-label="Previous turn"
              onClick={() => change((current) => changeTurn(current, -1))}
              disabled={state.turn <= 1}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-background/60 text-foreground transition hover:border-primary/55 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <div className="text-center">
              <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
                Turn
              </p>
              <p
                data-testid="turn-value"
                className="mt-0.5 text-3xl leading-none font-semibold text-foreground tabular-nums"
              >
                {state.turn}
              </p>
            </div>
            <button
              type="button"
              aria-label="Next turn"
              title="End turn, run Pokémon Checkup, and switch sides"
              onClick={handleAdvanceTurn}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-primary/45 bg-primary/10 text-primary transition hover:border-primary/75 hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdvanceTurn}
            className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow-sm transition hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SkipForward className="size-4" aria-hidden="true" />
            End Turn
            <span className="text-[11px] font-medium opacity-80">Checkup + switch</span>
          </button>

          <div className="mt-3 flex min-h-8 items-center justify-center">
            {turnBanner ? (
              <span
                key={turnBanner.key}
                role="status"
                data-testid="turn-banner"
                className={cn(
                  "ba-turn-banner inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                  turnBanner.side === "you"
                    ? "border-primary/60 bg-primary/10 text-primary shadow-glow-sm"
                    : "border-amber-300/60 bg-amber-400/10 text-amber-200 shadow-[0_0_14px_-4px_rgba(251,191,36,0.75)]",
                )}
              >
                {turnBanner.side === "you" ? (
                  <>
                    Your Turn
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    Opponent&apos;s Turn
                  </>
                )}
              </span>
            ) : (
              <span className="text-center text-[11px] text-muted-foreground">
                End Turn switches sides, clears actions &amp; runs Pokémon Checkup.
              </span>
            )}
          </div>

          <div className="relative mt-3">
            <div
              role="group"
              aria-label="Whose turn is it"
              className="grid grid-cols-2 gap-4"
            >
              {(
                [
                  { value: "you", label: "Your Turn", Icon: User },
                  { value: "opponent", label: "Opponent's Turn", Icon: Users },
                ] as { value: TurnSide; label: string; Icon: typeof User }[]
              ).map(({ value, label, Icon }) => {
                const active = state.turnSide === value;
                const pulsing = turnPulse?.side === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => change((current) => setTurnSide(current, value))}
                    className={cn(
                      "relative flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-3 sm:text-sm",
                      active
                        ? value === "you"
                          ? "border-primary/70 bg-primary/15 text-primary shadow-glow-sm"
                          : "border-amber-300/70 bg-amber-400/15 text-amber-200 shadow-[0_0_14px_-4px_rgba(251,191,36,0.75)]"
                        : "border-border bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {pulsing && turnPulse && (
                      <span
                        key={turnPulse.key}
                        aria-hidden="true"
                        data-testid={`turn-pulse-${value}`}
                        className="ba-turn-flash pointer-events-none absolute inset-0 rounded-xl"
                      />
                    )}
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <span
                key={turnPulse?.key ?? "idle"}
                aria-hidden="true"
                data-testid="turn-arrow"
                className={cn(
                  "grid size-8 place-items-center rounded-full border border-primary/65 bg-background text-primary shadow-glow-sm",
                  turnPulse && "ba-turn-arrow",
                )}
              >
                <ArrowLeftRight className="size-4" />
              </span>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
              Once per turn
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {ACTION_CHIPS.map(({ key, label, icon: Icon }) => {
                const active = state.actions[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => change((current) => toggleAction(current, key))}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:text-sm",
                      active
                        ? "border-primary/60 bg-primary/15 text-primary shadow-glow-sm"
                        : "border-border bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-md border",
                        active ? "border-primary/60 bg-primary/20" : "border-border",
                      )}
                    >
                      {active ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Icon className="size-3" aria-hidden="true" />
                      )}
                    </span>
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Tap a chip again to reset that once-per-turn marker.
            </p>
          </div>
        </section>

        <section className={panelClass} aria-labelledby="coin-heading">
          <h2
            id="coin-heading"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <Coins className="size-4 text-primary" aria-hidden="true" />
            Coin Flip
          </h2>

          <div className="mt-4 flex flex-col items-center rounded-xl border border-border bg-background/40 p-4">
            <div
              aria-hidden="true"
              className={cn(
                "grid size-20 place-items-center rounded-full border-2 bg-gradient-to-br from-primary/30 via-card to-background shadow-glow-sm transition-colors duration-300",
                lastFlip === "heads"
                  ? "border-primary/80"
                  : lastFlip === "tails"
                    ? "border-amber-300/60"
                    : "border-border",
                flipping && "animate-spin [animation-duration:0.65s] motion-reduce:animate-none",
              )}
            >
              <Coins
                className={cn(
                  "size-8",
                  lastFlip ? "text-primary" : "text-muted-foreground",
                )}
              />
            </div>
            <output
              aria-live="polite"
              className={cn(
                "mt-3 min-h-8 text-center text-2xl font-bold tracking-[0.18em] uppercase",
                flipping
                  ? "text-muted-foreground"
                  : lastFlip === "heads"
                    ? "text-primary"
                    : lastFlip === "tails"
                      ? "text-amber-200"
                      : "text-muted-foreground",
              )}
            >
              {flipLabel}
            </output>
            <p className="mt-1 text-center text-xs text-muted-foreground">
              {flipping
                ? "Coin in the air…"
                : lastFlip
                  ? "Result saved to this match."
                  : "Flip to start a quick heads or tails call."}
            </p>
            <button
              type="button"
              onClick={handleFlip}
              disabled={flipping}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:w-auto sm:min-w-40"
            >
              <Coins className="size-4" aria-hidden="true" />
              {flipping ? "Flipping…" : "Flip Coin"}
            </button>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
              Last {FLIP_HISTORY_LIMIT} flips
            </p>
            <div className="mt-2 flex min-h-7 flex-wrap items-center gap-1.5" aria-label="Last 5 flips">
              {state.coinHistory.length === 0 ? (
                <span className="text-xs text-muted-foreground">No flips yet</span>
              ) : (
                state.coinHistory.map((flip, index) => (
                  <span
                    key={`${flip}-${index}`}
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
                      flip === "heads"
                        ? "border-primary/45 bg-primary/10 text-primary"
                        : "border-amber-300/40 bg-amber-400/10 text-amber-200",
                    )}
                  >
                    {flip}
                  </span>
                ))
              )}
            </div>
          </div>
        </section>

        <section className={`${panelClass} lg:col-span-2`} aria-labelledby="prizes-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="prizes-heading"
                className="flex items-center gap-2 text-base font-semibold text-foreground"
              >
                <Trophy className="size-4 text-primary" aria-hidden="true" />
                Prize Cards
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Tap a face-down slot when a prize is taken, or tap again to put it back.
              </p>
            </div>
            <span className="rounded-full border border-border bg-background/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              6 prizes each
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <PrizeTracker
              owner="player"
              title="Your Prizes"
              prizes={state.playerPrizes}
              onToggle={handleTogglePrize}
            />
            <PrizeTracker
              owner="opponent"
              title="Opponent Prizes"
              prizes={state.opponentPrizes}
              compact
              onToggle={handleTogglePrize}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Face-down cards glow with your accent color; taken slots fade with a check mark.
          </p>
        </section>
      </div>

      {checkupToast && (
        <div
          key={checkupToast.key}
          role="status"
          data-testid="checkup-toast"
          className="ba-checkup-in fixed right-4 bottom-4 z-50 w-[min(23rem,calc(100vw-2rem))] rounded-2xl border border-primary/55 bg-card/95 p-4 shadow-glow-sm backdrop-blur-md"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Sparkles className="size-4" aria-hidden="true" />
            Pokémon Checkup
          </div>
          <ul className="mt-2 space-y-1.5">
            {checkupToast.messages.map((message, index) => (
              <li
                key={`${checkupToast.key}-${index}`}
                className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
              >
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary shadow-glow-sm"
                />
                <span>{message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </BattlePage>
  );
}
