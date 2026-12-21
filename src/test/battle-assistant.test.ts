import { describe, expect, it } from "vitest";

import {
  DEFAULT_MATCH_STATE,
  adjustDamage,
  advanceTurn,
  changeTurn,
  clearConditions,
  createMatchState,
  flipCoin,
  parseMatchState,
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
  type MatchState,
} from "@/lib/battle-assistant";

function sample(overrides: Partial<MatchState> = {}): MatchState {
  return { ...createMatchState(), ...overrides };
}

function sequenceRandom(values: number[]) {
  let index = 0;
  return () => values[index++] ?? 0.5;
}

describe("battle assistant state", () => {
  it("starts with clean default match values", () => {
    expect(DEFAULT_MATCH_STATE.hpMode).toBe("damage");
    expect(DEFAULT_MATCH_STATE.damage).toBe(0);
    expect(DEFAULT_MATCH_STATE.maxHp).toBe(220);
    expect(DEFAULT_MATCH_STATE.conditions).toEqual([]);
    expect(DEFAULT_MATCH_STATE.turn).toBe(1);
    expect(DEFAULT_MATCH_STATE.turnSide).toBe("you");
    expect(DEFAULT_MATCH_STATE.actions).toEqual({
      supporter: false,
      energy: false,
      retreated: false,
    });
    expect(DEFAULT_MATCH_STATE.coinHistory).toEqual([]);
    expect(DEFAULT_MATCH_STATE.playerPrizes).toHaveLength(6);
    expect(DEFAULT_MATCH_STATE.opponentPrizes).toHaveLength(6);
  });

  it("tracks damage and remaining HP with clamped quick adjustments", () => {
    let state = sample();
    state = adjustDamage(state, 10);
    state = adjustDamage(state, 30);
    state = adjustDamage(state, 50);
    expect(state.damage).toBe(90);
    expect(remainingHp(state)).toBe(130);

    state = adjustDamage(state, -50);
    expect(state.damage).toBe(40);
    state = adjustDamage(state, -100);
    expect(state.damage).toBe(0);
    state = adjustDamage(state, 500);
    expect(state.damage).toBe(220);
    expect(remainingHp(state)).toBe(0);

    state = resetDamage(state);
    expect(state.damage).toBe(0);
    state = setHpMode(state, "remaining");
    expect(state.hpMode).toBe("remaining");
    expect(remainingHp(state)).toBe(220);
  });

  it("updates max HP and clamps existing damage to the new maximum", () => {
    let state = adjustDamage(sample(), 200);
    state = setMaxHp(state, 80);
    expect(state.maxHp).toBe(80);
    expect(state.damage).toBe(80);
    state = setMaxHp(state, 1500);
    expect(state.maxHp).toBe(999);
  });

  it("toggles and clears special conditions", () => {
    let state = sample();
    state = toggleCondition(state, "burn");
    state = toggleCondition(state, "poison");
    expect(state.conditions).toEqual(["burn", "poison"]);
    state = toggleCondition(state, "burn");
    expect(state.conditions).toEqual(["poison"]);
    expect(clearConditions(state).conditions).toEqual([]);
  });

  it("changes turns, switches side, and toggles once-per-turn actions", () => {
    let state = sample();
    state = changeTurn(state, 1);
    expect(state.turn).toBe(2);
    state = changeTurn(state, -10);
    expect(state.turn).toBe(1);
    state = setTurnSide(state, "opponent");
    expect(state.turnSide).toBe("opponent");
    state = toggleAction(state, "supporter");
    state = toggleAction(state, "energy");
    expect(state.actions).toEqual({ supporter: true, energy: true, retreated: false });
    state = toggleAction(state, "supporter");
    expect(state.actions.supporter).toBe(false);
  });

  it("flips coins deterministically and keeps only the last five results", () => {
    expect(flipCoin(() => 0.1)).toBe("heads");
    expect(flipCoin(() => 0.9)).toBe("tails");

    let state = sample();
    for (const result of ["heads", "tails", "heads", "tails", "heads", "tails"] as const) {
      state = recordCoinFlip(state, result);
    }
    expect(state.coinHistory).toEqual(["tails", "heads", "tails", "heads", "tails"]);
  });

  it("advances the turn automatically and applies every checkup effect in order", () => {
    const result = advanceTurn(
      sample({
        damage: 20,
        conditions: ["poison", "burn", "asleep", "paralyzed"],
        actions: { supporter: true, energy: true, retreated: true },
        coinHistory: ["tails"],
      }),
      sequenceRandom([0.1, 0.9]),
    );

    expect(result.fromSide).toBe("you");
    expect(result.toSide).toBe("opponent");
    expect(result.state.turn).toBe(2);
    expect(result.state.turnSide).toBe("opponent");
    expect(result.state.actions).toEqual({
      supporter: false,
      energy: false,
      retreated: false,
    });
    expect(result.state.damage).toBe(50);
    expect(result.state.conditions).toEqual(["poison", "asleep"]);
    expect(result.state.coinHistory).toEqual(["tails", "heads", "tails"]);
    expect(result.messages).toEqual([
      "Poison: +10 damage",
      "Burn: +20 damage — flipped HEADS, cured!",
      "Asleep: flipped TAILS, still Asleep",
      "Paralyzed cleared",
    ]);
  });

  it("keeps Burn active on tails and wakes up on heads during checkup", () => {
    const result = advanceTurn(
      sample({
        turn: 4,
        turnSide: "opponent",
        conditions: ["burn", "asleep"],
      }),
      sequenceRandom([0.9, 0.1]),
    );

    expect(result.state.turn).toBe(5);
    expect(result.state.turnSide).toBe("you");
    expect(result.state.damage).toBe(20);
    expect(result.state.conditions).toEqual(["burn"]);
    expect(result.state.coinHistory).toEqual(["heads", "tails"]);
    expect(result.messages).toEqual([
      "Burn: +20 damage — flipped TAILS, still Burned",
      "Asleep: flipped HEADS, woke up!",
    ]);
  });

  it("switches sides and resets actions even when no checkup effects apply", () => {
    const result = advanceTurn(
      sample({
        turn: 4,
        turnSide: "opponent",
        actions: { supporter: true, energy: true, retreated: true },
      }),
      sequenceRandom([]),
    );

    expect(result.state.turn).toBe(5);
    expect(result.state.turnSide).toBe("you");
    expect(result.state.actions).toEqual({
      supporter: false,
      energy: false,
      retreated: false,
    });
    expect(result.state.coinHistory).toEqual([]);
    expect(result.messages).toEqual([]);
  });

  it("toggles each prize slot only at valid indexes", () => {
    let state = sample();
    state = togglePrize(state, "player", 0);
    state = togglePrize(state, "opponent", 5);
    expect(state.playerPrizes[0]).toBe("taken");
    expect(state.playerPrizes[1]).toBe("remaining");
    expect(state.opponentPrizes[5]).toBe("taken");
    expect(prizeCounts(state.playerPrizes)).toEqual({ taken: 1, remaining: 5 });
    expect(prizeCounts(state.opponentPrizes)).toEqual({ taken: 1, remaining: 5 });

    const unchanged = togglePrize(state, "player", 6);
    expect(unchanged).toBe(state);
    state = togglePrize(state, "player", 0);
    expect(state.playerPrizes[0]).toBe("remaining");
  });

  it("parses valid persisted state and falls back on corrupt storage", () => {
    let saved = sample();
    saved = adjustDamage(saved, 70);
    saved = toggleCondition(saved, "asleep");
    saved = recordCoinFlip(saved, "heads");
    saved = togglePrize(saved, "player", 2);

    const raw = JSON.stringify(saved);
    expect(parseMatchState(raw)).toEqual(saved);
    expect(parseMatchState("{not-json")).toEqual(DEFAULT_MATCH_STATE);
    expect(parseMatchState(JSON.stringify({ ...saved, playerPrizes: ["taken"] }))).toEqual(
      DEFAULT_MATCH_STATE,
    );
  });
});
