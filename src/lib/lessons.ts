export const OFFICIAL_PLAYLIST_URL =
  "https://www.youtube.com/playlist?list=PLQWzKIaERirxzCBYxhCHh2kaDbSK6mkqs";

export type LessonId = "setup-basics" | "first-turn" | "attacking-knockouts" | "evolving-retreating";

export type LessonStatus = "not-started" | "in-progress" | "completed";

export type LessonProgressEntry = {
  status: LessonStatus;
};

export type LessonsProgress = Record<LessonId, LessonProgressEntry>;

export type LessonStep = {
  target: LessonTarget;
  instruction: string;
  hint: string;
  success: string;
};

export type LessonDefinition = {
  id: LessonId;
  number: number;
  title: string;
  description: string;
  videoUrl: string;
  steps: LessonStep[];
};

export type LessonTarget =
  | "playerActive"
  | "playerBench"
  | "bench-charmander"
  | "playerAttack"
  | "playerRetreat"
  | "opponentWeakness"
  | "prizes"
  | "deck"
  | "hand-energy"
  | "hand-charmander"
  | "hand-supporter"
  | "hand-raichu";

export type EnergyType = "lightning" | "fire" | "water" | "psychic" | "colorless";
export type CardKind = "energy" | "basic" | "supporter" | "evolution";

export type EnergyCost = {
  name: string;
  cost: EnergyType[];
  damage: number;
};

export type BoardPokemon = {
  id: string;
  name: string;
  type: EnergyType;
  hp: number;
  maxHp: number;
  energy: EnergyType[];
  attack: EnergyCost;
  retreatCost: number;
  weakness?: EnergyType;
  weaknessMultiplier?: number;
  evolvesFrom?: string;
};

export type CardModel = {
  id: string;
  name: string;
  kind: CardKind;
  type?: EnergyType;
  hp?: number;
  attack?: EnergyCost;
  retreatCost?: number;
  evolvesFrom?: string;
  detail?: string;
};

export type BoardFlags = {
  energyAttached: boolean;
  basicBenched: boolean;
  supporterUsed: boolean;
  attackInspected: boolean;
  weaknessChecked: boolean;
  attackUsed: boolean;
  prizeTaken: boolean;
  evolved: boolean;
  retreatPaid: boolean;
  retreated: boolean;
};

export type BoardState = {
  playerActive: BoardPokemon | null;
  playerBench: Array<BoardPokemon | null>;
  opponentActive: BoardPokemon | null;
  opponentBench: Array<BoardPokemon | null>;
  hand: CardModel[];
  prizes: {
    player: number;
    opponent: number;
  };
  deckCount: number;
  flags: BoardFlags;
};

export type LessonActionResult = {
  correct: boolean;
  board: BoardState;
  nextStepIndex: number;
  completed: boolean;
  message: string;
};

export const HAND_ENERGY: CardModel = {
  id: "energy",
  name: "Lightning Energy",
  kind: "energy",
  type: "lightning",
  detail: "Basic Energy",
};

export const HAND_CHARMANDER: CardModel = {
  id: "charmander",
  name: "Charmander",
  kind: "basic",
  type: "fire",
  hp: 60,
  attack: { name: "Ember", cost: ["fire"], damage: 30 },
  retreatCost: 1,
  detail: "Basic Pokémon",
};

export const HAND_SUPPORTER: CardModel = {
  id: "supporter",
  name: "Professor's Research",
  kind: "supporter",
  detail: "Supporter · Draw 2 cards",
};

export const HAND_RAICHU: CardModel = {
  id: "raichu",
  name: "Raichu",
  kind: "evolution",
  type: "lightning",
  hp: 120,
  attack: { name: "Thunderbolt", cost: ["lightning", "lightning"], damage: 90 },
  retreatCost: 2,
  evolvesFrom: "Pikachu",
  detail: "Evolves from Pikachu",
};

export const LESSONS: LessonDefinition[] = [
  {
    id: "setup-basics",
    number: 1,
    title: "Setup & Board Basics",
    description: "Learn Active Spot, Bench, Prize Cards, and Deck.",
    videoUrl: "https://www.youtube.com/watch?v=7qPxe0eYaSE",
    steps: [
      {
        target: "playerActive",
        instruction:
          "Your Active Pokémon starts in the center and is the only Pokémon that can attack. Tap your Active Spot to begin.",
        hint: "Your Pikachu is waiting in the Active Spot at the center of your side of the mat.",
        success: "Active Spot located! That's where your attacking Pokémon lives.",
      },
      {
        target: "playerBench",
        instruction:
          "The Bench is your backup area — up to 5 Pokémon can wait here. Tap an empty Bench slot.",
        hint: "Look for the dashed Bench slots next to your Active Pokémon.",
        success: "Bench found! Keep up to 5 Benched Pokémon ready to swap in.",
      },
      {
        target: "prizes",
        instruction:
          "Prize Cards are your path to victory. Tap your Prize stack to see how many you need to take.",
        hint: "Find the face-down Prize Cards stack on your side of the mat.",
        success:
          "Prize Cards spotted! Take one each time you knock out an opponent's Pokémon.",
      },
      {
        target: "deck",
        instruction:
          "Your deck holds the cards you draw every turn. Tap your deck to finish the tour.",
        hint: "Your deck is the face-down stack near the Prize Cards.",
        success: "Deck located! You now know the four key zones of the playmat.",
      },
    ],
  },
  {
    id: "first-turn",
    number: 2,
    title: "Your First Turn",
    description: "Attach 1 Energy, play a Basic Pokémon to the Bench, and use a Supporter.",
    videoUrl: "https://www.youtube.com/watch?v=UVXikvmSlTI",
    steps: [
      {
        target: "hand-energy",
        instruction:
          "Start your turn by powering up your Active Pokémon. Tap the Lightning Energy in your hand to attach it to Pikachu.",
        hint: "Energy cards live in your hand at the bottom of the mat. Look for the yellow Lightning Energy.",
        success: "1 Energy attached! You may attach 1 Energy each turn.",
      },
      {
        target: "hand-charmander",
        instruction:
          "Benched Pokémon help you set up future attackers. Tap Charmander in your hand to play it onto your Bench.",
        hint: "Pick the Basic Pokémon in your hand, then tap it to place it on the Bench.",
        success:
          "Charmander is on your Bench! Basic Pokémon can be played straight to the Bench.",
      },
      {
        target: "hand-supporter",
        instruction:
          "Supporters are powerful Trainer cards you can use once per turn. Tap Professor's Research in your hand to play it.",
        hint: "The Supporter in your hand is Professor's Research.",
        success: "Supporter used! Remember: only one Supporter per turn.",
      },
    ],
  },
  {
    id: "attacking-knockouts",
    number: 3,
    title: "Attacking & Knockouts",
    description: "Check Energy costs, deal damage, take a Prize Card, and understand Weakness.",
    videoUrl: "https://www.youtube.com/watch?v=Wjap1pjZV4A",
    steps: [
      {
        target: "playerAttack",
        instruction:
          "Pikachu's attack, Thunder Strike, costs 1 Lightning and 1 Colorless Energy. Tap the attack to check its cost.",
        hint: "Look at the attack strip on your Active Pokémon.",
        success:
          "Thunder Strike costs 1 Lightning + 1 Colorless — and you have exactly enough Energy.",
      },
      {
        target: "opponentWeakness",
        instruction:
          "Squirtle's Weakness badge shows Lightning ×2. Tap it to see how Weakness changes damage.",
        hint: "Tap the Weakness badge on Squirtle's card.",
        success:
          "Weakness doubles Lightning damage: Thunder Strike's 40 damage becomes 80!",
      },
      {
        target: "playerAttack",
        instruction:
          "Your Energy covers the attack cost. Tap Thunder Strike again to attack Squirtle.",
        hint: "Tap Pikachu's Thunder Strike attack strip to deal 80 damage.",
        success: "Direct hit! 40 × 2 Weakness = 80 damage — Squirtle is Knocked Out!",
      },
      {
        target: "prizes",
        instruction:
          "Knocking out a Pokémon earns a Prize Card. Tap your Prize Cards to take one.",
        hint: "Tap your face-down Prize Cards stack.",
        success: "Prize taken! You need 6 Prize Cards to win a game.",
      },
    ],
  },
  {
    id: "evolving-retreating",
    number: 4,
    title: "Evolving & Retreating",
    description: "Evolve a Pokémon, pay Retreat Cost, and swap your Active Pokémon.",
    videoUrl: "https://www.youtube.com/watch?v=p4MfAnzUSdo",
    steps: [
      {
        target: "hand-raichu",
        instruction:
          "Raichu evolves from Pikachu. Tap Raichu in your hand to evolve your Active Pokémon.",
        hint: "Select the Raichu evolution card in your hand.",
        success:
          "Pikachu evolved into Raichu! Attached Energy and damage stay on the new Pokémon.",
      },
      {
        target: "playerRetreat",
        instruction:
          "Raichu has a Retreat Cost of 2 Energy. Tap its Retreat Cost to pay it.",
        hint: "Tap the Retreat Cost badge on your Active Raichu.",
        success: "Retreat Cost paid! The top 2 Energy went to the discard pile.",
      },
      {
        target: "bench-charmander",
        instruction:
          "Now choose which Benched Pokémon becomes your new Active. Tap Charmander on your Bench.",
        hint: "Pick Charmander from your Bench slots.",
        success:
          "Charmander is now Active and Raichu moved to the Bench — retreat complete!",
      },
    ],
  },
];

export const LESSON_STATUS_LABEL: Record<LessonStatus, string> = {
  "not-started": "Not Started",
  "in-progress": "In Progress",
  completed: "Completed",
};

export function isLessonStatus(value: unknown): value is LessonStatus {
  return value === "not-started" || value === "in-progress" || value === "completed";
}

export function getLesson(id: LessonId): LessonDefinition {
  return LESSONS.find((lesson) => lesson.id === id) ?? LESSONS[0];
}

export function getNextLessonId(id: LessonId): LessonId | null {
  const index = LESSONS.findIndex((lesson) => lesson.id === id);
  return index >= 0 && index < LESSONS.length - 1 ? LESSONS[index + 1].id : null;
}

export function emptyLessonsProgress(): LessonsProgress {
  return {
    "setup-basics": { status: "not-started" },
    "first-turn": { status: "not-started" },
    "attacking-knockouts": { status: "not-started" },
    "evolving-retreating": { status: "not-started" },
  };
}

export function parseLessonsProgress(raw: string | null): LessonsProgress {
  const progress = emptyLessonsProgress();
  if (!raw) return progress;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return progress;
    for (const lesson of LESSONS) {
      const entry = (parsed as Record<string, unknown>)[lesson.id];
      if (!entry || typeof entry !== "object") continue;
      const status = (entry as Record<string, unknown>).status;
      if (isLessonStatus(status)) progress[lesson.id] = { status };
    }
  } catch {
    // Corrupt or unavailable storage falls back to a fresh track.
  }
  return progress;
}

export function markLessonStarted(progress: LessonsProgress, id: LessonId): LessonsProgress {
  const current = progress[id];
  if (current.status === "in-progress" || current.status === "completed") return progress;
  return { ...progress, [id]: { status: "in-progress" } };
}

export function markLessonCompleted(progress: LessonsProgress, id: LessonId): LessonsProgress {
  if (progress[id].status === "completed") return progress;
  return { ...progress, [id]: { status: "completed" } };
}

export function completedLessonCount(progress: LessonsProgress): number {
  return LESSONS.reduce((total, lesson) => total + (progress[lesson.id].status === "completed" ? 1 : 0), 0);
}

export function overallProgressPercent(progress: LessonsProgress): number {
  return Math.round((completedLessonCount(progress) / LESSONS.length) * 100);
}

export function handTargetFor(card: CardModel): LessonTarget {
  if (card.kind === "energy") return "hand-energy";
  if (card.kind === "supporter") return "hand-supporter";
  if (card.kind === "evolution") return "hand-raichu";
  return "hand-charmander";
}

function baseFlags(): BoardFlags {
  return {
    energyAttached: false,
    basicBenched: false,
    supporterUsed: false,
    attackInspected: false,
    weaknessChecked: false,
    attackUsed: false,
    prizeTaken: false,
    evolved: false,
    retreatPaid: false,
    retreated: false,
  };
}

function makePikachu(energy: EnergyType[] = []): BoardPokemon {
  return {
    id: "pikachu",
    name: "Pikachu",
    type: "lightning",
    hp: 70,
    maxHp: 70,
    energy: [...energy],
    attack: { name: "Thunder Strike", cost: ["lightning", "colorless"], damage: 40 },
    retreatCost: 1,
    weakness: "fighting",
    weaknessMultiplier: 2,
  };
}

function makeRaichu(energy: EnergyType[] = []): BoardPokemon {
  return {
    id: "raichu",
    name: "Raichu",
    type: "lightning",
    hp: 120,
    maxHp: 120,
    energy: [...energy],
    attack: { name: "Thunderbolt", cost: ["lightning", "lightning"], damage: 90 },
    retreatCost: 2,
    weakness: "fighting",
    weaknessMultiplier: 2,
    evolvesFrom: "Pikachu",
  };
}

function makeCharmander(): BoardPokemon {
  return {
    id: "charmander",
    name: "Charmander",
    type: "fire",
    hp: 60,
    maxHp: 60,
    energy: [],
    attack: { name: "Ember", cost: ["fire"], damage: 30 },
    retreatCost: 1,
    weakness: "water",
    weaknessMultiplier: 2,
  };
}

function makeSquirtle(): BoardPokemon {
  return {
    id: "squirtle",
    name: "Squirtle",
    type: "water",
    hp: 60,
    maxHp: 60,
    energy: ["water"],
    attack: { name: "Water Gun", cost: ["water"], damage: 20 },
    retreatCost: 1,
    weakness: "lightning",
    weaknessMultiplier: 2,
  };
}

export function createInitialBoard(lessonId: LessonId): BoardState {
  const base = {
    opponentActive: makeSquirtle(),
    opponentBench: [null, null] as Array<BoardPokemon | null>,
    prizes: { player: 6, opponent: 6 },
    deckCount: 60,
    flags: baseFlags(),
  };

  if (lessonId === "setup-basics") {
    return {
      ...base,
      playerActive: makePikachu(),
      playerBench: [null, null, null, null, null],
      hand: [HAND_ENERGY, HAND_CHARMANDER, HAND_SUPPORTER],
    };
  }

  if (lessonId === "first-turn") {
    return {
      ...base,
      playerActive: makePikachu(),
      playerBench: [null, null, null, null, null],
      hand: [HAND_ENERGY, HAND_CHARMANDER, HAND_SUPPORTER],
    };
  }

  if (lessonId === "attacking-knockouts") {
    return {
      ...base,
      playerActive: makePikachu(["lightning", "colorless"]),
      playerBench: [makeCharmander(), null, null, null, null],
      hand: [HAND_SUPPORTER],
    };
  }

  return {
    ...base,
    playerActive: makePikachu(["lightning", "lightning"]),
    playerBench: [makeCharmander(), null, null, null, null],
    hand: [HAND_RAICHU],
  };
}

function removeCard(cards: CardModel[], predicate: (card: CardModel) => boolean) {
  const index = cards.findIndex(predicate);
  if (index < 0) return { cards, card: null as CardModel | null };
  return {
    cards: [...cards.slice(0, index), ...cards.slice(index + 1)],
    card: cards[index],
  };
}

export function calculateDamage(
  attacker: BoardPokemon,
  defender: BoardPokemon,
): { damage: number; multiplier: number; weak: boolean } {
  const weak = Boolean(defender.weakness && defender.weakness === attacker.type);
  const multiplier = weak ? (defender.weaknessMultiplier ?? 2) : 1;
  return { damage: attacker.attack.damage * multiplier, multiplier, weak };
}

function successResult(next: BoardState, stepIndex: number, completed: boolean, message: string): LessonActionResult {
  return {
    correct: true,
    board: next,
    nextStepIndex: stepIndex + 1,
    completed,
    message,
  };
}

export function evaluateLessonAction(
  lessonId: LessonId,
  stepIndex: number,
  board: BoardState,
  target: string,
): LessonActionResult {
  const lesson = getLesson(lessonId);
  if (stepIndex < 0 || stepIndex >= lesson.steps.length) {
    return {
      correct: false,
      board,
      nextStepIndex: stepIndex,
      completed: true,
      message: "This lesson is already complete. Replay it or head back to the lesson track.",
    };
  }

  const step = lesson.steps[stepIndex];
  if (target !== step.target) {
    return {
      correct: false,
      board,
      nextStepIndex: stepIndex,
      completed: false,
      message: "Not quite — that's not the move the coach is asking for. Tap Hint to see where to look.",
    };
  }

  const completed = stepIndex + 1 >= lesson.steps.length;

  if (lessonId === "setup-basics") {
    return successResult(board, stepIndex, completed, step.success);
  }

  if (lessonId === "first-turn") {
    if (stepIndex === 0) {
      const taken = removeCard(board.hand, (card) => card.kind === "energy");
      const energy = taken.card?.type ?? "lightning";
      if (!taken.card || !board.playerActive) {
        return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "That Energy isn't in hand anymore." };
      }
      const next: BoardState = {
        ...board,
        hand: taken.cards,
        playerActive: { ...board.playerActive, energy: [...board.playerActive.energy, energy] },
        flags: { ...board.flags, energyAttached: true },
      };
      return successResult(next, stepIndex, completed, step.success);
    }

    if (stepIndex === 1) {
      const taken = removeCard(board.hand, (card) => card.kind === "basic" && card.id === "charmander");
      if (!taken.card) {
        return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "That Basic Pokémon isn't in hand anymore." };
      }
      const benchIndex = board.playerBench.findIndex((slot) => slot === null);
      if (benchIndex < 0) {
        return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "Your Bench is already full." };
      }
      const playerBench = board.playerBench.map((slot, index) => (index === benchIndex ? makeCharmander() : slot));
      const next: BoardState = {
        ...board,
        hand: taken.cards,
        playerBench,
        flags: { ...board.flags, basicBenched: true },
      };
      return successResult(next, stepIndex, completed, step.success);
    }

    const taken = removeCard(board.hand, (card) => card.kind === "supporter");
    if (!taken.card) {
      return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "That Supporter isn't in hand anymore." };
    }
    const next: BoardState = {
      ...board,
      hand: taken.cards,
      flags: { ...board.flags, supporterUsed: true },
    };
    return successResult(next, stepIndex, completed, step.success);
  }

  if (lessonId === "attacking-knockouts") {
    if (stepIndex === 0) {
      const next: BoardState = {
        ...board,
        flags: { ...board.flags, attackInspected: true },
      };
      return successResult(next, stepIndex, completed, step.success);
    }

    if (stepIndex === 1) {
      const next: BoardState = {
        ...board,
        flags: { ...board.flags, weaknessChecked: true },
      };
      return successResult(next, stepIndex, completed, step.success);
    }

    if (stepIndex === 2) {
      if (!board.playerActive || !board.opponentActive) {
        return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "There is no Pokémon to attack right now." };
      }
      const { damage, multiplier, weak } = calculateDamage(board.playerActive, board.opponentActive);
      const remaining = Math.max(0, board.opponentActive.hp - damage);
      const next: BoardState = {
        ...board,
        opponentActive: { ...board.opponentActive, hp: remaining },
        flags: { ...board.flags, attackUsed: true },
      };
      const message =
        remaining === 0
          ? `Direct hit! ${board.playerActive.attack.damage}${weak ? ` × ${multiplier} Weakness` : ""} = ${damage} damage — ${board.opponentActive.name} is Knocked Out!`
          : `${board.playerActive.attack.name} dealt ${damage} damage. ${board.opponentActive.name} has ${remaining} HP left.`;
      return successResult(next, stepIndex, completed, message);
    }

    const next: BoardState = {
      ...board,
      prizes: { ...board.prizes, player: Math.max(0, board.prizes.player - 1) },
      flags: { ...board.flags, prizeTaken: true },
    };
    return successResult(next, stepIndex, completed, step.success);
  }

  // evolving-retreating
  if (stepIndex === 0) {
    if (!board.playerActive) {
      return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "There is no Active Pokémon to evolve right now." };
    }
    const taken = removeCard(board.hand, (card) => card.kind === "evolution" && card.id === "raichu");
    if (!taken.card) {
      return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "Raichu isn't in hand anymore." };
    }
    const next: BoardState = {
      ...board,
      hand: taken.cards,
      playerActive: makeRaichu(board.playerActive.energy),
      flags: { ...board.flags, evolved: true },
    };
    return successResult(next, stepIndex, completed, step.success);
  }

  if (stepIndex === 1) {
    if (!board.playerActive) {
      return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "There is no Active Pokémon to retreat." };
    }
    const cost = board.playerActive.retreatCost;
    if (board.playerActive.energy.length < cost) {
      return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "Not enough Energy attached to pay Raichu's Retreat Cost." };
    }
    const next: BoardState = {
      ...board,
      playerActive: {
        ...board.playerActive,
        energy: board.playerActive.energy.slice(0, board.playerActive.energy.length - cost),
      },
      flags: { ...board.flags, retreatPaid: true },
    };
    return successResult(next, stepIndex, completed, step.success);
  }

  if (!board.playerActive) {
    return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "There is no Active Pokémon to swap out." };
  }
  const benchIndex = board.playerBench.findIndex((slot) => slot?.id === "charmander");
  if (benchIndex < 0) {
    return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "Charmander isn't on your Bench." };
  }
  const incoming = board.playerBench[benchIndex];
  if (!incoming) {
    return { correct: false, board, nextStepIndex: stepIndex, completed: false, message: "That Bench slot is empty." };
  }
  const playerBench = board.playerBench.map((slot, index) => (index === benchIndex ? board.playerActive : slot));
  const next: BoardState = {
    ...board,
    playerActive: incoming,
    playerBench,
    flags: { ...board.flags, retreated: true },
  };
  return successResult(next, stepIndex, completed, step.success);
}
