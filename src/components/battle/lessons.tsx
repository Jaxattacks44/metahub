import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Circle,
  Droplet,
  ExternalLink,
  Flame,
  Lightbulb,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Youtube,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { BackLink } from "@/components/back-link";
import { useLessons } from "@/hooks/use-lessons";
import {
  LESSONS,
  LESSON_STATUS_LABEL,
  OFFICIAL_PLAYLIST_URL,
  completedLessonCount,
  createInitialBoard,
  evaluateLessonAction,
  getLesson,
  getNextLessonId,
  handTargetFor,
  overallProgressPercent,
  type BoardPokemon,
  type BoardState,
  type CardModel,
  type EnergyType,
  type LessonDefinition,
  type LessonId,
  type LessonStatus,
  type LessonStep,
  type LessonsProgress,
  type SpecialCondition,
} from "@/lib/lessons";

type TypeStyle = {
  label: string;
  border: string;
  chip: string;
  gradient: string;
  icon: LucideIcon;
};

const TYPE_STYLES: Record<EnergyType, TypeStyle> = {
  lightning: {
    label: "Lightning",
    border: "border-yellow-400/45",
    chip: "border-yellow-400/35 bg-yellow-400/15 text-yellow-200",
    gradient: "from-yellow-400/15 via-card/80 to-background/75",
    icon: Zap,
  },
  fire: {
    label: "Fire",
    border: "border-orange-400/45",
    chip: "border-orange-400/35 bg-orange-400/15 text-orange-200",
    gradient: "from-orange-400/15 via-card/80 to-background/75",
    icon: Flame,
  },
  water: {
    label: "Water",
    border: "border-sky-400/45",
    chip: "border-sky-400/35 bg-sky-400/15 text-sky-200",
    gradient: "from-sky-400/15 via-card/80 to-background/75",
    icon: Droplet,
  },
  psychic: {
    label: "Psychic",
    border: "border-fuchsia-400/45",
    chip: "border-fuchsia-400/35 bg-fuchsia-400/15 text-fuchsia-200",
    gradient: "from-fuchsia-400/15 via-card/80 to-background/75",
    icon: Sparkles,
  },
  fighting: {
    label: "Fighting",
    border: "border-amber-500/45",
    chip: "border-amber-500/35 bg-amber-500/15 text-amber-200",
    gradient: "from-amber-500/15 via-card/80 to-background/75",
    icon: Swords,
  },
  colorless: {
    label: "Colorless",
    border: "border-slate-400/40",
    chip: "border-slate-400/35 bg-slate-400/15 text-slate-200",
    gradient: "from-slate-400/10 via-card/80 to-background/75",
    icon: Star,
  },
};

const STATUS_STYLES: Record<
  LessonStatus,
  { badge: string; icon: LucideIcon; action: string }
> = {
  "not-started": {
    badge: "border-border/80 bg-background/40 text-muted-foreground",
    icon: Circle,
    action: "Start lesson",
  },
  "in-progress": {
    badge: "border-primary/50 bg-primary/10 text-primary",
    icon: Play,
    action: "Continue lesson",
  },
  completed: {
    badge: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    icon: Check,
    action: "Review lesson",
  },
};

const CONDITION_STYLES: Record<
  SpecialCondition,
  { label: string; chip: string; glow: string }
> = {
  poison: {
    label: "Poison",
    chip: "border-fuchsia-400/55 bg-fuchsia-500/15 text-fuchsia-200",
    glow: "shadow-[0_0_14px_-2px_rgb(232_121_249)]",
  },
  burn: {
    label: "Burn",
    chip: "border-orange-400/55 bg-orange-500/15 text-orange-200",
    glow: "shadow-[0_0_14px_-2px_rgb(251_146_60)]",
  },
  sleep: {
    label: "Asleep",
    chip: "border-sky-400/55 bg-sky-500/15 text-sky-200",
    glow: "shadow-[0_0_14px_-2px_rgb(56_189_248)]",
  },
  paralyzed: {
    label: "Paralyzed",
    chip: "border-yellow-400/60 bg-yellow-500/15 text-yellow-200",
    glow: "shadow-[0_0_14px_-2px_rgb(250_204_21)]",
  },
  confused: {
    label: "Confused",
    chip: "border-violet-400/55 bg-violet-500/15 text-violet-200",
    glow: "shadow-[0_0_14px_-2px_rgb(167_139_250)]",
  },
};

type Feedback = {
  tone: "success" | "error";
  text: string;
};

/** Battle > Lessons: lesson track plus interactive Pokémon TCG walkthrough. */
export function Lessons() {
  const { progress, startLesson, completeLesson } = useLessons();
  const [activeLessonId, setActiveLessonId] = useState<LessonId | null>(null);
  const [board, setBoard] = useState<BoardState | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [hintOn, setHintOn] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const openLesson = (id: LessonId) => {
    setActiveLessonId(id);
    setBoard(createInitialBoard(id));
    setStepIndex(0);
    setHintOn(false);
    setFeedback(null);
    startLesson(id);
    if (typeof window !== "undefined") {
      const nextHash = `#${id}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}${nextHash}`,
        );
      }
    }
  };

  const closeLesson = () => {
    setActiveLessonId(null);
    setBoard(null);
    setStepIndex(0);
    setHintOn(false);
    setFeedback(null);
    if (typeof window !== "undefined" && window.location.hash) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  };

  useEffect(() => {
    const syncFromHash = () => {
      const hashId = window.location.hash.slice(1) as LessonId;
      const lesson = LESSONS.find((item) => item.id === hashId);
      if (!lesson) return;
      setActiveLessonId(lesson.id);
      setBoard(createInitialBoard(lesson.id));
      setStepIndex(0);
      setHintOn(false);
      setFeedback(null);
      startLesson(lesson.id);
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [startLesson]);

  const handleZone = (target: string) => {
    if (!activeLessonId || !board) return;
    const lesson = getLesson(activeLessonId);
    if (stepIndex >= lesson.steps.length) return;

    const result = evaluateLessonAction(activeLessonId, stepIndex, board, target);
    if (!result.correct) {
      setFeedback({ tone: "error", text: result.message });
      return;
    }

    setBoard(result.board);
    setStepIndex(result.nextStepIndex);
    setHintOn(false);
    setFeedback({ tone: "success", text: result.message });
    if (result.completed) completeLesson(activeLessonId);
  };

  const activeLesson = activeLessonId ? getLesson(activeLessonId) : null;

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl flex-col px-4 pt-4 pb-10 sm:px-6">
      <div className="flex h-9 items-center">
        <BackLink hubId="battle" />
      </div>

      <div className="animate-hub-in mt-5 flex flex-1 flex-col">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Battle
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Lessons
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Learn Pokémon TCG basics step by step with interactive practice boards and a live coach.
            </p>
          </div>
          {!activeLesson && (
            <span className="rounded-full border border-primary/35 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
              {completedLessonCount(progress)} / {LESSONS.length} completed
            </span>
          )}
        </header>

        {activeLesson && board ? (
          <LessonWalkthrough
            lesson={activeLesson}
            board={board}
            stepIndex={stepIndex}
            hintOn={hintOn}
            feedback={feedback}
            nextLessonId={getNextLessonId(activeLesson.id)}
            onAction={handleZone}
            onToggleHint={() => setHintOn((value) => !value)}
            onBack={closeLesson}
            onReplay={() => openLesson(activeLesson.id)}
            onNext={(id) => openLesson(id)}
          />
        ) : (
          <LessonTrack progress={progress} onOpen={openLesson} />
        )}
      </div>
    </main>
  );
}

function LessonTrack({
  progress,
  onOpen,
}: {
  progress: LessonsProgress;
  onOpen: (id: LessonId) => void;
}) {
  const completed = completedLessonCount(progress);
  const percent = overallProgressPercent(progress);

  return (
    <div className="mt-5">
      <section
        aria-labelledby="lesson-progress-heading"
        className="glass-panel rounded-3xl p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="lesson-progress-heading" className="text-sm font-semibold text-foreground">
              Your progress
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {completed} of {LESSONS.length} lessons completed
            </p>
          </div>
          <span className="text-sm font-semibold tabular-nums text-primary">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Overall lesson progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full border border-border/60 bg-background/60"
        >
          <div
            className="h-full rounded-full bg-primary shadow-[0_0_18px_-2px_var(--primary)] transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>

        <a
          href={OFFICIAL_PLAYLIST_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-4 flex items-center gap-3 rounded-2xl border border-border/75 bg-card/45 px-3.5 py-3 transition hover:border-primary/45 hover:bg-card/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-400/35 bg-red-500/15 text-red-300">
            <Youtube className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-foreground">
              Need a visual? Watch Official How-to-Play Playlist
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Official Pokémon TCG video walkthroughs on YouTube
            </span>
          </span>
          <ExternalLink
            className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-primary"
            aria-hidden="true"
          />
        </a>
      </section>

      <ol className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Lesson track">
        {LESSONS.map((lesson) => {
          const status = progress[lesson.id].status;
          const statusStyle = STATUS_STYLES[status];
          const StatusIcon = statusStyle.icon;

          return (
            <li key={lesson.id} className="h-full">
              <a
                href={`#${lesson.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  onOpen(lesson.id);
                }}
                aria-label={`Lesson ${lesson.number}: ${lesson.title}. ${LESSON_STATUS_LABEL[status]}. ${statusStyle.action}.`}
                data-testid={`lesson-card-${lesson.id}`}
                className="group flex h-full w-full flex-col rounded-3xl border border-border/75 bg-card/40 p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card/65 hover:shadow-[0_18px_45px_-28px_var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full border text-sm font-bold tabular-nums ${
                      status === "not-started"
                        ? "border-border/80 bg-background/50 text-muted-foreground"
                        : "border-primary/55 bg-primary/15 text-primary shadow-[0_0_20px_-8px_var(--primary)]"
                    }`}
                  >
                    {lesson.number}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusStyle.badge}`}
                  >
                    <StatusIcon className="h-3 w-3" aria-hidden="true" />
                    {LESSON_STATUS_LABEL[status]}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground sm:text-lg">
                  {lesson.title}
                </h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {lesson.description}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                  <span className="text-xs text-muted-foreground">
                    {lesson.steps.length} guided steps
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    {statusStyle.action}
                    <ChevronRight
                      className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function LessonWalkthrough({
  lesson,
  board,
  stepIndex,
  hintOn,
  feedback,
  nextLessonId,
  onAction,
  onToggleHint,
  onBack,
  onReplay,
  onNext,
}: {
  lesson: LessonDefinition;
  board: BoardState;
  stepIndex: number;
  hintOn: boolean;
  feedback: Feedback | null;
  nextLessonId: LessonId | null;
  onAction: (target: string) => void;
  onToggleHint: () => void;
  onBack: () => void;
  onReplay: () => void;
  onNext: (id: LessonId) => void;
}) {
  const completed = stepIndex >= lesson.steps.length;
  const currentStep = completed ? null : (lesson.steps[stepIndex] ?? null);

  return (
    <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(315px,0.85fr)] lg:items-start">
      <Playmat
        board={board}
        currentStep={currentStep}
        hintOn={hintOn}
        onAction={onAction}
      />
      <CoachPanel
        lesson={lesson}
        stepIndex={stepIndex}
        hintOn={hintOn}
        feedback={feedback}
        nextLessonId={nextLessonId}
        onToggleHint={onToggleHint}
        onBack={onBack}
        onReplay={onReplay}
        onNext={onNext}
      />
    </div>
  );
}

function Playmat({
  board,
  currentStep,
  hintOn,
  onAction,
}: {
  board: BoardState;
  currentStep: LessonStep | null;
  hintOn: boolean;
  onAction: (target: string) => void;
}) {
  const hintClass = (target: string) =>
    hintOn && currentStep?.target === target ? "lesson-hint" : "";

  return (
    <section aria-label="Interactive playmat" className="glass-panel rounded-3xl p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2">
        <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-[9px] text-primary">
            VS
          </span>
          Practice Board
        </div>
        <span className="rounded-full border border-border/70 bg-background/40 px-2.5 py-1 text-[10px] text-muted-foreground">
          Tap glowing zones when hinted
        </span>
      </div>

      <div className="rounded-2xl border border-border/70 bg-background/35 p-2.5 sm:p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Opponent
            </span>
            <span className="text-[10px] text-muted-foreground">
              Prize Cards: {board.prizes.opponent}
            </span>
          </div>
          <span className="inline-flex flex-wrap items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
            {board.lastCoinFlip && (
              <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                Last flip: {board.lastCoinFlip === "heads" ? "HEADS" : "TAILS"}
              </span>
            )}
            <span>Active + Bench</span>
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap items-start gap-2.5">
          <div className="min-w-[160px] flex-1 sm:max-w-[220px]">
            {board.opponentActive ? (
              <PokemonCard
                pokemon={board.opponentActive}
                side="opponent"
                hintClass={hintClass}
                onAction={onAction}
              />
            ) : (
              <EmptyCard label="Opponent Active" />
            )}
          </div>
          <div className="min-w-[122px] flex-1">
            <p className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              Opponent Bench
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {board.opponentBench.map((_, index) => (
                <div
                  key={index}
                  className="flex h-[64px] items-center justify-center rounded-xl border border-dashed border-border/70 bg-card/20 text-[10px] text-muted-foreground"
                >
                  Bench
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="my-2 flex items-center gap-2 px-1" aria-hidden="true">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary/25 to-primary/45" />
        <Swords className="h-3.5 w-3.5 text-primary/75" />
        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-primary/25 to-primary/45" />
      </div>

      <div className="rounded-2xl border border-primary/25 bg-card/30 p-2.5 sm:p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">
            You
          </span>
          <span className="inline-flex flex-wrap items-center justify-end gap-2 text-[10px] text-muted-foreground">
            {board.stadium && (
              <span className="rounded-full border border-primary/45 bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                Stadium: {board.stadium}
              </span>
            )}
            <span>
              Prizes: {board.prizes.player} · Deck: {board.deckCount}
            </span>
          </span>
        </div>

        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            {board.playerActive ? (
              <PokemonCard
                pokemon={board.playerActive}
                side="player"
                hintClass={hintClass}
                onAction={onAction}
              />
            ) : (
              <EmptyCard label="Your Active" />
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:w-[132px] sm:flex-col">
            <StackButton
              label="Prize Cards"
              count={board.prizes.player}
              unit="left"
              target="prizes"
              ariaLabel={`Your Prize Cards: ${board.prizes.player} remaining`}
              hintClass={hintClass("prizes")}
              onClick={() => onAction("prizes")}
            />
            <StackButton
              label="Deck"
              count={board.deckCount}
              unit="cards"
              target="deck"
              ariaLabel={`Your Deck: ${board.deckCount} cards`}
              hintClass={hintClass("deck")}
              onClick={() => onAction("deck")}
            />
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              Your Bench
            </p>
            <span className="text-[10px] text-muted-foreground">5 slots</span>
          </div>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5 sm:gap-2">
            {board.playerBench.map((slot, index) => {
              const slotTarget = slot ? `bench-${slot.id}` : "playerBench";
              return (
                <button
                  key={index}
                  type="button"
                  data-lesson-target={slotTarget}
                  onClick={() => onAction(slotTarget)}
                  aria-label={
                    slot
                      ? `Bench slot ${index + 1}: ${slot.name}, ${slot.hp} of ${slot.maxHp} HP`
                      : `Empty Bench slot ${index + 1}`
                  }
                  className={`flex min-h-[74px] items-center justify-center rounded-xl border p-1.5 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    slot
                      ? "border-border/80 bg-card/55 hover:border-primary/45 hover:bg-card/75"
                      : "border-dashed border-border/75 bg-background/30 text-muted-foreground hover:border-primary/40 hover:bg-card/40"
                  } ${hintClass(slotTarget)}`}
                >
                  {slot ? (
                    <BenchPokemon pokemon={slot} />
                  ) : (
                    <span className="text-[9px] leading-tight">Bench</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              Your Hand
            </p>
            <span className="text-[10px] text-muted-foreground">
              {board.hand.length} {board.hand.length === 1 ? "card" : "cards"}
            </span>
          </div>
          <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1" aria-label="Your Hand">
            {board.hand.length === 0 ? (
              <div className="flex h-[92px] w-full items-center justify-center rounded-2xl border border-dashed border-border/70 bg-background/25 text-xs text-muted-foreground">
                Hand empty
              </div>
            ) : (
              board.hand.map((card) => (
                <HandCard
                  key={card.id}
                  card={card}
                  hintClass={hintClass(handTargetFor(card))}
                  onClick={() => onAction(handTargetFor(card))}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function EnergyIcon({ type, size = "sm" }: { type: EnergyType; size?: "sm" | "md" }) {
  const style = TYPE_STYLES[type];
  const Icon = style.icon;
  return (
    <span
      role="img"
      aria-label={`${style.label} Energy`}
      title={`${style.label} Energy`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border ${style.chip} ${
        size === "md" ? "h-5 w-5" : "h-4 w-4"
      }`}
    >
      <Icon className={size === "md" ? "h-3 w-3" : "h-2.5 w-2.5"} aria-hidden="true" />
    </span>
  );
}

function PokemonCard({
  pokemon,
  side,
  hintClass,
  onAction,
}: {
  pokemon: BoardPokemon;
  side: "player" | "opponent";
  hintClass: (target: string) => string;
  onAction: (target: string) => void;
}) {
  const style = TYPE_STYLES[pokemon.type];
  const TypeIcon = style.icon;
  const hpPercent = Math.max(0, Math.min(100, (pokemon.hp / pokemon.maxHp) * 100));
  const isPlayer = side === "player";

  const conditionBadges =
    pokemon.conditions && pokemon.conditions.length > 0 ? (
      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        {pokemon.conditions.map((condition) => {
          const conditionStyle = CONDITION_STYLES[condition];
          if (isPlayer) {
            return (
              <span
                key={condition}
                className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[8px] font-semibold tracking-wide uppercase ${conditionStyle.chip} ${conditionStyle.glow}`}
              >
                {conditionStyle.label}
              </span>
            );
          }
          const conditionTarget = `opponent-${condition}`;
          return (
            <button
              key={condition}
              type="button"
              data-lesson-target={conditionTarget}
              onClick={() => onAction(conditionTarget)}
              aria-label={`${conditionStyle.label} condition on ${pokemon.name}`}
              className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[8px] font-semibold tracking-wide uppercase transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${conditionStyle.chip} ${conditionStyle.glow} ${hintClass(
                conditionTarget,
              )}`}
            >
              {conditionStyle.label}
            </button>
          );
        })}
      </div>
    ) : null;

  const header = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase ${style.chip}`}
        >
          <TypeIcon className="h-3 w-3" aria-hidden="true" />
          {style.label}
        </span>
        <span className="text-[9px] font-medium text-muted-foreground">
          {pokemon.evolvesFrom ? `Stage 1 · ${pokemon.evolvesFrom}` : "Basic"}
        </span>
      </div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <span className="truncate text-sm font-semibold text-foreground">{pokemon.name}</span>
        <span className="shrink-0 text-[11px] font-semibold tabular-nums text-foreground">
          HP {pokemon.hp}/{pokemon.maxHp}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full border border-border/50 bg-background/70">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            isPlayer ? "bg-primary" : "bg-rose-400"
          }`}
          style={{ width: `${hpPercent}%` }}
        />
      </div>
      <div className="mt-2 flex min-h-[18px] flex-wrap items-center gap-1">
        {pokemon.energy.length > 0 ? (
          pokemon.energy.map((energy, index) => (
            <EnergyIcon key={`${energy}-${index}`} type={energy} />
          ))
        ) : (
          <span className="text-[9px] text-muted-foreground">No Energy attached</span>
        )}
      </div>
      {pokemon.tool && (
        <p className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">
          Tool: {pokemon.tool}
        </p>
      )}
      {conditionBadges}
      {pokemon.hp === 0 && (
        <p className="mt-2 inline-flex rounded-full border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 text-[9px] font-bold tracking-wider text-rose-200 uppercase">
          Knocked Out
        </p>
      )}
    </>
  );

  const attackDetails = (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="flex items-center gap-1">
          {pokemon.attack.cost.map((energy, index) => (
            <EnergyIcon key={`${energy}-${index}`} type={energy} />
          ))}
        </div>
        <p className="mt-1 truncate text-[10px] font-semibold text-foreground">
          {pokemon.attack.name}
        </p>
      </div>
      <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">
        {pokemon.attack.damage}
      </span>
    </div>
  );

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br p-2.5 ${style.border} ${style.gradient}`}
    >
      {isPlayer ? (
        <button
          type="button"
          data-lesson-target="playerActive"
          onClick={() => onAction("playerActive")}
          aria-label={`Your Active Pokémon: ${pokemon.name}, ${pokemon.hp} of ${pokemon.maxHp} HP, ${pokemon.energy.length} Energy attached`}
          className={`w-full rounded-xl p-1 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass(
            "playerActive",
          )}`}
        >
          {header}
        </button>
      ) : (
        <div className="rounded-xl p-1">{header}</div>
      )}

      {isPlayer ? (
        <button
          type="button"
          data-lesson-target="playerAttack"
          onClick={() => onAction("playerAttack")}
          aria-label={`${pokemon.attack.name}, cost ${pokemon.attack.cost.length} Energy, ${pokemon.attack.damage} damage`}
          className={`mt-2 w-full rounded-xl border border-border/70 bg-background/50 px-2 py-1.5 text-left transition hover:border-primary/45 hover:bg-background/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass(
            "playerAttack",
          )}`}
        >
          {attackDetails}
        </button>
      ) : (
        <button
          type="button"
          data-lesson-target="opponentAttack"
          onClick={() => onAction("opponentAttack")}
          aria-label={`${pokemon.name} attack: ${pokemon.attack.name}, cost ${pokemon.attack.cost.length} Energy, ${pokemon.attack.damage} damage`}
          className={`mt-2 w-full rounded-xl border border-border/65 bg-background/40 px-2 py-1.5 text-left transition hover:border-primary/45 hover:bg-background/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass(
            "opponentAttack",
          )}`}
        >
          {attackDetails}
        </button>
      )}

      {isPlayer && pokemon.conditions?.includes("confused") && (
        <button
          type="button"
          data-lesson-target="confusion-check"
          onClick={() => onAction("confusion-check")}
          aria-label={`Try Confused Attack with ${pokemon.name}`}
          className={`mt-2 w-full rounded-xl border border-violet-400/45 bg-violet-500/10 px-2 py-1.5 text-left text-[10px] font-semibold text-violet-100 transition hover:border-violet-300/70 hover:bg-violet-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass(
            "confusion-check",
          )}`}
        >
          Try Confused Attack — flip a coin
        </button>
      )}

      {isPlayer ? (
        <div className="mt-2 flex items-stretch gap-1.5">
          <button
            type="button"
            data-lesson-target="playerRetreat"
            onClick={() => onAction("playerRetreat")}
            aria-label={`Retreat Cost: ${pokemon.retreatCost}`}
            className={`flex flex-1 items-center justify-between gap-1 rounded-xl border border-border/70 bg-background/40 px-2 py-1.5 text-left transition hover:border-primary/45 hover:bg-background/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass(
              "playerRetreat",
            )}`}
          >
            <span className="inline-flex items-center gap-1 text-[9px] font-medium text-muted-foreground">
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Retreat Cost
            </span>
            <span className="flex items-center gap-0.5">
              {pokemon.retreatCost === 0 ? (
                <span className="text-[9px] font-semibold text-muted-foreground">Free</span>
              ) : (
                Array.from({ length: pokemon.retreatCost }).map((_, index) => (
                  <EnergyIcon key={index} type="colorless" />
                ))
              )}
            </span>
          </button>
          {pokemon.weakness && (
            <span
              title={`Weakness: ${TYPE_STYLES[pokemon.weakness].label} ×${pokemon.weaknessMultiplier ?? 2}`}
              className="inline-flex items-center gap-1 rounded-xl border border-border/70 bg-background/40 px-2 py-1.5 text-[9px] text-muted-foreground"
            >
              Weak
              <EnergyIcon type={pokemon.weakness} />
            </span>
          )}
        </div>
      ) : (
        <>
          {pokemon.weakness && (
            <button
              type="button"
              data-lesson-target="opponentWeakness"
              onClick={() => onAction("opponentWeakness")}
              aria-label={`Weakness: ${TYPE_STYLES[pokemon.weakness].label} ×${
                pokemon.weaknessMultiplier ?? 2
              }`}
              className={`mt-2 flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-2 py-1.5 text-left text-[9px] text-amber-100 transition hover:border-amber-300/60 hover:bg-amber-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass(
                "opponentWeakness",
              )}`}
            >
              <span className="inline-flex items-center gap-1">
                <span className="font-semibold tracking-wide uppercase">Weakness</span>
                <EnergyIcon type={pokemon.weakness} />
              </span>
              <span className="font-bold">×{pokemon.weaknessMultiplier ?? 2}</span>
            </button>
          )}
          {(pokemon.conditions?.length ?? 0) > 0 && (
            <button
              type="button"
              data-lesson-target="checkup"
              onClick={() => onAction("checkup")}
              aria-label={`Run Pokémon Checkup for ${pokemon.name}`}
              className={`mt-2 w-full rounded-xl border border-primary/40 bg-primary/10 px-2 py-1.5 text-left text-[10px] font-semibold text-primary transition hover:border-primary/65 hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass(
                "checkup",
              )}`}
            >
              Run Pokémon Checkup
            </button>
          )}
        </>
      )}
    </div>
  );
}

function BenchPokemon({ pokemon }: { pokemon: BoardPokemon }) {
  const style = TYPE_STYLES[pokemon.type];
  const TypeIcon = style.icon;
  return (
    <span className="flex min-w-0 flex-col items-center gap-0.5">
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${style.chip}`}
      >
        <TypeIcon className="h-3 w-3" aria-hidden="true" />
      </span>
      <span className="max-w-full truncate text-[9px] font-semibold text-foreground">
        {pokemon.name}
      </span>
      <span className="text-[8px] tabular-nums text-muted-foreground">
        {pokemon.hp}/{pokemon.maxHp}
      </span>
      {pokemon.energy.length > 0 && (
        <span className="flex max-w-full items-center justify-center gap-0.5">
          {pokemon.energy.slice(0, 3).map((energy, index) => (
            <EnergyIcon key={index} type={energy} />
          ))}
        </span>
      )}
    </span>
  );
}

function HandCard({
  card,
  hintClass,
  onClick,
}: {
  card: CardModel;
  hintClass: string;
  onClick: () => void;
}) {
  const target = handTargetFor(card);
  const style = TYPE_STYLES[card.type ?? "colorless"];
  const TypeIcon = style.icon;
  const baseClass = `flex min-h-[96px] w-[112px] shrink-0 flex-col justify-between gap-1.5 rounded-2xl border border-border/80 bg-card/55 p-2 text-left transition hover:border-primary/50 hover:bg-card/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass}`;

  if (card.kind === "energy") {
    return (
      <button
        type="button"
        data-lesson-target={target}
        onClick={onClick}
        aria-label={`${card.name} in hand`}
        className={baseClass}
      >
        <span
          className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${style.chip}`}
        >
          <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="text-[11px] leading-tight font-semibold text-foreground">
          {card.name}
        </span>
        <span className="text-[9px] text-muted-foreground">{card.detail ?? "Energy"}</span>
      </button>
    );
  }

  if (card.kind === "supporter") {
    return (
      <button
        type="button"
        data-lesson-target={target}
        onClick={onClick}
        aria-label={`${card.name} Supporter in hand`}
        className={baseClass}
      >
        <span className="inline-flex w-fit rounded-full border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[8px] font-semibold tracking-wide text-primary uppercase">
          Supporter
        </span>
        <span className="text-[11px] leading-tight font-semibold text-foreground">
          {card.name}
        </span>
        <span className="text-[9px] leading-snug text-muted-foreground">{card.detail}</span>
      </button>
    );
  }

  if (card.kind === "item" || card.kind === "tool" || card.kind === "stadium") {
    const kindLabel =
      card.kind === "item" ? "Item" : card.kind === "tool" ? "Pokémon Tool" : "Stadium";
    return (
      <button
        type="button"
        data-lesson-target={target}
        onClick={onClick}
        aria-label={`${card.name} ${kindLabel} in hand`}
        className={baseClass}
      >
        <span
          className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${style.chip}`}
        >
          <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="text-[11px] leading-tight font-semibold text-foreground">
          {card.name}
        </span>
        <span className="text-[9px] leading-snug text-muted-foreground">{card.detail}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-lesson-target={target}
      onClick={onClick}
      aria-label={`${card.name} ${
        card.kind === "evolution" ? "evolution" : "Basic Pokémon"
      } in hand`}
      className={baseClass}
    >
      <span className="flex items-center justify-between gap-1">
        <span
          className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${style.chip}`}
        >
          <TypeIcon className="h-3 w-3" aria-hidden="true" />
        </span>
        <span className="text-[9px] tabular-nums text-muted-foreground">HP {card.hp}</span>
      </span>
      <span className="text-[11px] leading-tight font-semibold text-foreground">{card.name}</span>
      <span className="text-[9px] leading-snug text-muted-foreground">
        {card.kind === "evolution" ? card.evolvesFrom && `Evolves from ${card.evolvesFrom}` : "Basic Pokémon"}
      </span>
      {card.attack && (
        <span className="text-[9px] font-medium text-primary">
          {card.attack.name} · {card.attack.damage}
        </span>
      )}
    </button>
  );
}

function StackButton({
  label,
  count,
  unit,
  target,
  ariaLabel,
  hintClass,
  onClick,
}: {
  label: string;
  count: number;
  unit: string;
  target: string;
  ariaLabel: string;
  hintClass: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-lesson-target={target}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`group flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl border border-border/75 bg-background/40 px-2 py-2 text-center transition hover:border-primary/45 hover:bg-card/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${hintClass}`}
    >
      <span className="relative block h-10 w-7" aria-hidden="true">
        <span className="absolute inset-0 translate-x-0.5 rotate-[5deg] rounded-md border border-primary/35 bg-primary/10" />
        <span className="absolute inset-0 -translate-x-0.5 rounded-md border border-primary/55 bg-gradient-to-br from-primary/25 to-background/80 shadow-inner" />
      </span>
      <span className="text-[10px] font-semibold text-foreground">{label}</span>
      <span className="text-[9px] text-muted-foreground">
        {count} {unit}
      </span>
    </button>
  );
}

function EmptyCard({ label }: { label: string }) {
  return (
    <div className="flex min-h-[160px] items-center justify-center rounded-2xl border border-dashed border-border/70 bg-card/20 px-3 py-4 text-xs text-muted-foreground">
      {label}
    </div>
  );
}

function FeedbackBox({ feedback }: { feedback: Feedback }) {
  const isError = feedback.tone === "error";
  return (
    <p
      role={isError ? "alert" : "status"}
      className={`mt-3 flex items-start gap-2 rounded-2xl border px-3 py-2.5 text-xs leading-relaxed ${
        isError
          ? "border-amber-400/40 bg-amber-400/10 text-amber-100"
          : "border-primary/40 bg-primary/10 text-primary"
      }`}
    >
      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current">
        {isError ? "!" : <Check className="h-3 w-3" aria-hidden="true" />}
      </span>
      <span>{feedback.text}</span>
    </p>
  );
}

function CoachPanel({
  lesson,
  stepIndex,
  hintOn,
  feedback,
  nextLessonId,
  onToggleHint,
  onBack,
  onReplay,
  onNext,
}: {
  lesson: LessonDefinition;
  stepIndex: number;
  hintOn: boolean;
  feedback: Feedback | null;
  nextLessonId: LessonId | null;
  onToggleHint: () => void;
  onBack: () => void;
  onReplay: () => void;
  onNext: (id: LessonId) => void;
}) {
  const total = lesson.steps.length;
  const completed = stepIndex >= total;
  const step = completed ? null : lesson.steps[stepIndex];

  return (
    <aside
      aria-label="Coach panel"
      className="glass-panel rounded-3xl p-4 sm:p-5 lg:sticky lg:top-4"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border/75 bg-background/40 px-2.5 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary/45 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Lessons
        </button>
        <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold tracking-[0.14em] text-primary uppercase">
          Lesson {lesson.number}
        </span>
      </div>

      <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground">{lesson.title}</h2>

      {completed ? (
        <div className="mt-4">
          <div className="rounded-2xl border border-primary/40 bg-primary/10 p-4">
            <div className="flex items-center gap-2 text-primary">
              <Trophy className="h-5 w-5" aria-hidden="true" />
              <span className="text-sm font-semibold tracking-[0.12em] uppercase">
                Lesson Complete!
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-foreground">{lesson.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Nice work — progress saved on this device.
            </p>
          </div>

          {feedback && <FeedbackBox feedback={feedback} />}

          <div className="mt-4 flex flex-col gap-2">
            {nextLessonId && (
              <button
                type="button"
                onClick={() => onNext(nextLessonId)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_0_24px_-8px_var(--primary)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Next Lesson
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-background/40 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/45 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Back to Lessons
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-background/40 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/45 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay Lesson
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-primary">
              Step {stepIndex + 1} of {total}
            </span>
            <span className="text-[10px] text-muted-foreground">Interactive practice</span>
          </div>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {lesson.steps.map((_, index) => (
              <span
                key={index}
                className={`h-1.5 flex-1 rounded-full transition ${
                  index < stepIndex
                    ? "bg-primary"
                    : index === stepIndex
                      ? "bg-primary/80 shadow-[0_0_10px_var(--primary)]"
                      : "bg-border/80"
                }`}
              />
            ))}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-foreground">{step?.instruction}</p>

          {feedback && <FeedbackBox feedback={feedback} />}

          {hintOn && step && (
            <p className="mt-3 flex items-start gap-2 rounded-2xl border border-primary/35 bg-primary/10 px-3 py-2.5 text-xs leading-relaxed text-primary">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{step.hint}</span>
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleHint}
              aria-pressed={hintOn}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                hintOn
                  ? "border-primary/60 bg-primary/15 text-primary shadow-[0_0_18px_-6px_var(--primary)]"
                  : "border-border/80 bg-background/40 text-foreground hover:border-primary/45 hover:bg-primary/10"
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              Hint
            </button>

            <a
              href={lesson.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background/40 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/45 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-red-400/40 bg-red-500/15 text-red-300">
                <Youtube className="h-3 w-3" aria-hidden="true" />
              </span>
              Stuck? Watch Video Tutorial
            </a>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            Coach tip: Tap Hint to make the exact card or zone glow in your accent color, then tap
            that glowing area on the playmat.
          </p>
        </div>
      )}
    </aside>
  );
}
