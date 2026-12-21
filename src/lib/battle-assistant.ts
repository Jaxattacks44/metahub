import { z } from "zod";

export const CONDITION_IDS = ["burn", "poison", "asleep", "paralyzed", "confused"] as const;
export type ConditionId = (typeof CONDITION_IDS)[number];

export const CONDITIONS: { id: ConditionId; label: string }[] = [
  { id: "burn", label: "Burn" },
  { id: "poison", label: "Poison" },
  { id: "asleep", label: "Asleep" },
  { id: "paralyzed", label: "Paralyzed" },
  { id: "confused", label: "Confused" },
];

export const ACTION_KEYS = ["supporter", "energy", "retreated"] as const;
export type ActionKey = (typeof ACTION_KEYS)[number];

export const PRIZE_COUNT = 6;
export const FLIP_HISTORY_LIMIT = 5;
export const MIN_HP = 1;
export const MAX_HP = 999;
export const DEFAULT_MAX_HP = 220;
export const MIN_TURN = 1;
export const MAX_TURN = 999;

export type HpMode = "damage" | "remaining";
export type TurnSide = "you" | "opponent";
export type CoinSide = "heads" | "tails";
export type PrizeStatus = "remaining" | "taken";
export type PrizeOwner = "player" | "opponent";

export type MatchState = {
  hpMode: HpMode;
  damage: number;
  maxHp: number;
  conditions: ConditionId[];
  turn: number;
  turnSide: TurnSide;
  actions: Record<ActionKey, boolean>;
  coinHistory: CoinSide[];
  playerPrizes: PrizeStatus[];
  opponentPrizes: PrizeStatus[];
};

export type AdvanceTurnResult = {
  state: MatchState;
  fromSide: TurnSide;
  toSide: TurnSide;
  messages: string[];
};

const prizeStatusSchema = z.enum(["remaining", "taken"]);
const coinSideSchema = z.enum(["heads", "tails"]);

const matchStateSchema = z.object({
  hpMode: z.enum(["damage", "remaining"]),
  damage: z.number().int().min(0).max(MAX_HP),
  maxHp: z.number().int().min(MIN_HP).max(MAX_HP),
  conditions: z.array(z.enum(["burn", "poison", "asleep", "paralyzed", "confused"])),
  turn: z.number().int().min(MIN_TURN).max(MAX_TURN),
  turnSide: z.enum(["you", "opponent"]),
  actions: z.object({
    supporter: z.boolean(),
    energy: z.boolean(),
    retreated: z.boolean(),
  }),
  coinHistory: z.array(coinSideSchema).max(FLIP_HISTORY_LIMIT),
  playerPrizes: z.array(prizeStatusSchema).length(PRIZE_COUNT),
  opponentPrizes: z.array(prizeStatusSchema).length(PRIZE_COUNT),
});

function remainingSlots(): PrizeStatus[] {
  return Array.from({ length: PRIZE_COUNT }, () => "remaining");
}

export function createMatchState(): MatchState {
  return {
    hpMode: "damage",
    damage: 0,
    maxHp: DEFAULT_MAX_HP,
    conditions: [],
    turn: 1,
    turnSide: "you",
    actions: { supporter: false, energy: false, retreated: false },
    coinHistory: [],
    playerPrizes: remainingSlots(),
    opponentPrizes: remainingSlots(),
  };
}

/** Validated, refresh-safe match state fallback. */
export const DEFAULT_MATCH_STATE: MatchState = createMatchState();

export function parseMatchState(raw: string | null): MatchState {
  if (!raw) return createMatchState();

  try {
    const parsed = matchStateSchema.safeParse(JSON.parse(raw) as unknown);
    if (!parsed.success) return createMatchState();

    const data = parsed.data;
    return {
      ...data,
      damage: Math.min(data.damage, data.maxHp),
      conditions: [...new Set(data.conditions)],
      coinHistory: data.coinHistory.slice(0, FLIP_HISTORY_LIMIT),
      playerPrizes: [...data.playerPrizes],
      opponentPrizes: [...data.opponentPrizes],
    };
  } catch {
    return createMatchState();
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function remainingHp(state: MatchState): number {
  return Math.max(0, state.maxHp - state.damage);
}

export function adjustDamage(state: MatchState, delta: number): MatchState {
  if (!Number.isFinite(delta)) return state;
  return { ...state, damage: clamp(state.damage + delta, 0, state.maxHp) };
}

export function resetDamage(state: MatchState): MatchState {
  return state.damage === 0 ? state : { ...state, damage: 0 };
}

export function setHpMode(state: MatchState, hpMode: HpMode): MatchState {
  return state.hpMode === hpMode ? state : { ...state, hpMode };
}

export function setMaxHp(state: MatchState, maxHp: number): MatchState {
  const safeMax = Number.isFinite(maxHp) ? clamp(maxHp, MIN_HP, MAX_HP) : state.maxHp;
  return {
    ...state,
    maxHp: safeMax,
    damage: Math.min(state.damage, safeMax),
  };
}

export function toggleCondition(state: MatchState, id: ConditionId): MatchState {
  const isActive = state.conditions.includes(id);
  return {
    ...state,
    conditions: isActive
      ? state.conditions.filter((condition) => condition !== id)
      : [...state.conditions, id],
  };
}

export function clearConditions(state: MatchState): MatchState {
  return state.conditions.length === 0 ? state : { ...state, conditions: [] };
}

export function changeTurn(state: MatchState, delta: number): MatchState {
  if (!Number.isFinite(delta)) return state;
  return { ...state, turn: clamp(state.turn + delta, MIN_TURN, MAX_TURN) };
}

export function setTurnSide(state: MatchState, side: TurnSide): MatchState {
  return state.turnSide === side ? state : { ...state, turnSide: side };
}

export function toggleAction(state: MatchState, key: ActionKey): MatchState {
  return {
    ...state,
    actions: { ...state.actions, [key]: !state.actions[key] },
  };
}

export function flipCoin(random: () => number = Math.random): CoinSide {
  return random() < 0.5 ? "heads" : "tails";
}

export function recordCoinFlip(state: MatchState, result: CoinSide): MatchState {
  return {
    ...state,
    coinHistory: [result, ...state.coinHistory].slice(0, FLIP_HISTORY_LIMIT),
  };
}

/**
 * Ends the current turn, runs Pokémon Checkup, flips the active side, and clears
 * once-per-turn actions. The active Pokémon's conditions are tracked in this
 * single-Pokémon companion, so ending a turn is also the end of its turn for
 * Paralyzed's automatic recovery.
 */
export function advanceTurn(
  state: MatchState,
  random: () => number = Math.random,
): AdvanceTurnResult {
  const fromSide = state.turnSide;
  const toSide: TurnSide = fromSide === "you" ? "opponent" : "you";
  const remaining = new Set(state.conditions);
  const messages: string[] = [];
  let next = state;

  if (remaining.has("poison")) {
    next = adjustDamage(next, 10);
    messages.push("Poison: +10 damage");
  }

  if (remaining.has("burn")) {
    next = adjustDamage(next, 20);
    const coin = flipCoin(random);
    next = recordCoinFlip(next, coin);
    if (coin === "heads") {
      remaining.delete("burn");
      messages.push("Burn: +20 damage — flipped HEADS, cured!");
    } else {
      messages.push("Burn: +20 damage — flipped TAILS, still Burned");
    }
  }

  if (remaining.has("asleep")) {
    const coin = flipCoin(random);
    next = recordCoinFlip(next, coin);
    if (coin === "heads") {
      remaining.delete("asleep");
      messages.push("Asleep: flipped HEADS, woke up!");
    } else {
      messages.push("Asleep: flipped TAILS, still Asleep");
    }
  }

  if (remaining.has("paralyzed")) {
    remaining.delete("paralyzed");
    messages.push("Paralyzed cleared");
  }

  return {
    state: {
      ...next,
      conditions: CONDITION_IDS.filter((id) => remaining.has(id)),
      turn: clamp(state.turn + 1, MIN_TURN, MAX_TURN),
      turnSide: toSide,
      actions: { supporter: false, energy: false, retreated: false },
    },
    fromSide,
    toSide,
    messages,
  };
}

export function togglePrize(
  state: MatchState,
  owner: PrizeOwner,
  index: number,
): MatchState {
  if (!Number.isInteger(index) || index < 0 || index >= PRIZE_COUNT) return state;

  const key = owner === "player" ? "playerPrizes" : "opponentPrizes";
  return {
    ...state,
    [key]: state[key].map((status, slot) =>
      slot === index ? (status === "remaining" ? "taken" : "remaining") : status,
    ),
  };
}

export function prizeCounts(prizes: PrizeStatus[]): { remaining: number; taken: number } {
  const taken = prizes.filter((status) => status === "taken").length;
  return { taken, remaining: PRIZE_COUNT - taken };
}
