import { describe, expect, it } from "vitest";

import {
  LESSONS,
  OFFICIAL_PLAYLIST_URL,
  completedLessonCount,
  createInitialBoard,
  emptyLessonsProgress,
  evaluateLessonAction,
  getLesson,
  getNextLessonId,
  markLessonCompleted,
  markLessonStarted,
  overallProgressPercent,
  parseLessonsProgress,
  type BoardState,
  type LessonId,
} from "@/lib/lessons";

function runAction(lessonId: LessonId, stepIndex: number, board: BoardState, target: string) {
  return evaluateLessonAction(lessonId, stepIndex, board, target);
}

describe("lessons catalog and progress helpers", () => {
  it("defines the eight requested interactive lessons with official video links", () => {
    expect(LESSONS.map((lesson) => lesson.id)).toEqual([
      "setup-basics",
      "first-turn",
      "attacking-knockouts",
      "evolving-retreating",
      "special-conditions",
      "trainer-sequencing",
      "prize-race",
      "bench-setup",
    ]);
    expect(LESSONS.map((lesson) => lesson.title)).toEqual([
      "Setup & Board Basics",
      "Your First Turn",
      "Attacking & Knockouts",
      "Evolving & Retreating",
      "Special Conditions & Checkup",
      "Trainer Cards & Sequencing",
      "Prize Race & Knockouts",
      "Bench Management & Setup",
    ]);
    expect(OFFICIAL_PLAYLIST_URL).toBe(
      "https://www.youtube.com/playlist?list=PLQWzKIaERirxzCBYxhCHh2kaDbSK6mkqs",
    );
    expect(getLesson("setup-basics").videoUrl).toBe("https://www.youtube.com/watch?v=7qPxe0eYaSE");

    expect(LESSONS.map((lesson) => lesson.steps.length)).toEqual([4, 3, 4, 3, 9, 4, 3, 4]);
    for (const lesson of LESSONS) {
      if (lesson.number <= 4) {
        expect(lesson.videoUrl).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
      } else {
        expect(lesson.videoUrl).toBe(OFFICIAL_PLAYLIST_URL);
      }
      expect(lesson.steps.every((step) => step.instruction.length > 10 && step.hint.length > 5)).toBe(
        true,
      );
    }
    expect(getNextLessonId("setup-basics")).toBe("first-turn");
    expect(getNextLessonId("evolving-retreating")).toBe("special-conditions");
    expect(getNextLessonId("bench-setup")).toBeNull();
  });

  it("parses localStorage progress safely and tracks status badges", () => {
    expect(parseLessonsProgress(null)).toEqual(emptyLessonsProgress());
    expect(parseLessonsProgress("not-json")).toEqual(emptyLessonsProgress());
    expect(parseLessonsProgress(JSON.stringify({ wrong: true }))).toEqual(emptyLessonsProgress());

    const parsed = parseLessonsProgress(
      JSON.stringify({
        "setup-basics": { status: "completed" },
        "first-turn": { status: "in-progress" },
        "attacking-knockouts": { status: "unknown-status" },
        "evolving-retreating": { status: "completed" },
      }),
    );
    expect(parsed["setup-basics"].status).toBe("completed");
    expect(parsed["first-turn"].status).toBe("in-progress");
    expect(parsed["attacking-knockouts"].status).toBe("not-started");
    expect(completedLessonCount(parsed)).toBe(2);
    expect(overallProgressPercent(parsed)).toBe(25);

    let progress = emptyLessonsProgress();
    progress = markLessonStarted(progress, "setup-basics");
    expect(progress["setup-basics"].status).toBe("in-progress");
    progress = markLessonCompleted(progress, "setup-basics");
    expect(progress["setup-basics"].status).toBe("completed");
    progress = markLessonStarted(progress, "setup-basics");
    expect(progress["setup-basics"].status).toBe("completed");
    expect(completedLessonCount(progress)).toBe(1);
    expect(overallProgressPercent(progress)).toBe(13);
  });
});

describe("lesson walkthrough transitions", () => {
  it("teaches Active Spot, Bench, Prize Cards, and Deck in Setup & Board Basics", () => {
    const board = createInitialBoard("setup-basics");

    let result = runAction("setup-basics", 0, board, "bench-charmander");
    expect(result.correct).toBe(false);
    expect(result.message.length).toBeGreaterThan(5);
    expect(result.board).toBe(board);

    result = runAction("setup-basics", 0, board, "playerActive");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.name).toBe("Pikachu");
    expect(result.nextStepIndex).toBe(1);
    expect(result.completed).toBe(false);

    result = runAction("setup-basics", 1, board, "prizes");
    expect(result.correct).toBe(false);

    result = runAction("setup-basics", 1, board, "playerBench");
    expect(result.correct).toBe(true);
    expect(result.nextStepIndex).toBe(2);

    result = runAction("setup-basics", 2, board, "deck");
    expect(result.correct).toBe(false);

    result = runAction("setup-basics", 2, board, "prizes");
    expect(result.correct).toBe(true);
    expect(result.board.prizes.player).toBe(6);
    expect(result.nextStepIndex).toBe(3);

    result = runAction("setup-basics", 3, board, "playerBench");
    expect(result.correct).toBe(false);

    result = runAction("setup-basics", 3, board, "deck");
    expect(result.correct).toBe(true);
    expect(result.completed).toBe(true);
    expect(result.nextStepIndex).toBe(4);

    const afterComplete = runAction("setup-basics", 4, result.board, "playerActive");
    expect(afterComplete.correct).toBe(false);
    expect(afterComplete.completed).toBe(true);
  });

  it("guides energy attachment, benching a Basic, and playing a Supporter", () => {
    let board = createInitialBoard("first-turn");

    let result = runAction("first-turn", 0, board, "hand-charmander");
    expect(result.correct).toBe(false);
    expect(result.board).toBe(board);

    result = runAction("first-turn", 0, board, "hand-energy");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.energy).toEqual(["lightning"]);
    expect(result.board.hand.some((card) => card.kind === "energy")).toBe(false);
    expect(result.nextStepIndex).toBe(1);
    expect(result.completed).toBe(false);
    board = result.board;

    result = runAction("first-turn", 1, board, "hand-supporter");
    expect(result.correct).toBe(false);

    result = runAction("first-turn", 1, board, "hand-charmander");
    expect(result.correct).toBe(true);
    expect(result.board.playerBench.some((slot) => slot?.id === "charmander")).toBe(true);
    expect(result.board.hand.some((card) => card.kind === "basic")).toBe(false);
    expect(result.board.flags.basicBenched).toBe(true);
    expect(result.nextStepIndex).toBe(2);
    board = result.board;

    result = runAction("first-turn", 2, board, "hand-charmander");
    expect(result.correct).toBe(false);

    result = runAction("first-turn", 2, board, "hand-supporter");
    expect(result.correct).toBe(true);
    expect(result.board.hand.some((card) => card.kind === "supporter")).toBe(false);
    expect(result.board.flags.supporterUsed).toBe(true);
    expect(result.completed).toBe(true);
    expect(result.nextStepIndex).toBe(3);

    const afterComplete = runAction("first-turn", 3, board, "hand-supporter");
    expect(afterComplete.correct).toBe(false);
    expect(afterComplete.completed).toBe(true);
  });

  it("applies Weakness, takes a Prize Card, and resolves the knockout", () => {
    let board = createInitialBoard("attacking-knockouts");

    let result = runAction("attacking-knockouts", 0, board, "opponentWeakness");
    expect(result.correct).toBe(false);

    result = runAction("attacking-knockouts", 0, board, "playerAttack");
    expect(result.correct).toBe(true);
    expect(result.board.opponentActive?.hp).toBe(60);
    expect(result.board.flags.attackInspected).toBe(true);
    expect(result.completed).toBe(false);
    board = result.board;

    result = runAction("attacking-knockouts", 1, board, "prizes");
    expect(result.correct).toBe(false);

    result = runAction("attacking-knockouts", 1, board, "opponentWeakness");
    expect(result.correct).toBe(true);
    expect(result.board.opponentActive?.hp).toBe(60);
    expect(result.board.flags.weaknessChecked).toBe(true);
    board = result.board;

    result = runAction("attacking-knockouts", 2, board, "prizes");
    expect(result.correct).toBe(false);

    result = runAction("attacking-knockouts", 2, board, "playerAttack");
    expect(result.correct).toBe(true);
    expect(result.board.opponentActive?.hp).toBe(0);
    expect(result.board.flags.attackUsed).toBe(true);
    expect(result.board.prizes.player).toBe(6);
    expect(result.completed).toBe(false);
    board = result.board;

    result = runAction("attacking-knockouts", 3, board, "playerAttack");
    expect(result.correct).toBe(false);

    result = runAction("attacking-knockouts", 3, board, "prizes");
    expect(result.correct).toBe(true);
    expect(result.board.prizes.player).toBe(5);
    expect(result.board.flags.prizeTaken).toBe(true);
    expect(result.completed).toBe(true);
  });

  it("evolves, pays Retreat Cost, and switches Active with the benched Pokémon", () => {
    let board = createInitialBoard("evolving-retreating");

    let result = runAction("evolving-retreating", 0, board, "hand-charmander");
    expect(result.correct).toBe(false);

    result = runAction("evolving-retreating", 0, board, "hand-raichu");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.id).toBe("raichu");
    expect(result.board.playerActive?.name).toBe("Raichu");
    expect(result.board.playerActive?.attack.name).toBe("Thunderbolt");
    expect(result.board.playerActive?.hp).toBe(120);
    expect(result.board.playerActive?.energy).toEqual(["lightning", "lightning"]);
    expect(result.board.hand.some((card) => card.kind === "evolution")).toBe(false);
    expect(result.board.flags.evolved).toBe(true);
    board = result.board;

    result = runAction("evolving-retreating", 1, board, "bench-charmander");
    expect(result.correct).toBe(false);

    result = runAction("evolving-retreating", 1, board, "playerRetreat");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.energy).toEqual([]);
    expect(result.board.flags.retreatPaid).toBe(true);
    expect(result.completed).toBe(false);
    board = result.board;

    result = runAction("evolving-retreating", 2, board, "playerActive");
    expect(result.correct).toBe(false);

    result = runAction("evolving-retreating", 2, board, "bench-charmander");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.name).toBe("Charmander");
    expect(result.board.playerBench.some((slot) => slot?.id === "raichu")).toBe(true);
    expect(result.board.flags.retreated).toBe(true);
    expect(result.completed).toBe(true);

    const afterComplete = runAction("evolving-retreating", 3, result.board, "bench-raichu");
    expect(afterComplete.correct).toBe(false);
    expect(afterComplete.completed).toBe(true);
  });

  it("walks through Poison, Burn, Sleep, Paralysis, and Confusion in Special Conditions", () => {
    let board = createInitialBoard("special-conditions");
    expect(board.opponentActive?.conditions).toEqual([
      "poison",
      "burn",
      "sleep",
      "paralyzed",
    ]);
    expect(board.playerActive?.conditions).toEqual(["confused"]);

    let result = runAction("special-conditions", 0, board, "checkup");
    expect(result.correct).toBe(false);
    result = runAction("special-conditions", 0, board, "opponent-poison");
    expect(result.correct).toBe(true);
    expect(result.board.flags.conditionReviewed).toBe(true);
    board = result.board;

    result = runAction("special-conditions", 1, board, "checkup");
    expect(result.correct).toBe(true);
    expect(result.message).toContain("Poison applied +10 damage");
    expect(result.board.opponentActive?.hp).toBe(50);
    expect(result.board.flags.checkupRan).toBe(true);
    board = result.board;

    result = runAction("special-conditions", 2, board, "opponent-burn");
    expect(result.correct).toBe(true);
    board = result.board;

    result = runAction("special-conditions", 3, board, "checkup");
    expect(result.correct).toBe(true);
    expect(result.board.opponentActive?.hp).toBe(30);
    expect(result.board.opponentActive?.conditions).not.toContain("burn");
    expect(result.board.lastCoinFlip).toBe("heads");
    board = result.board;

    result = runAction("special-conditions", 4, board, "opponent-sleep");
    expect(result.correct).toBe(true);
    board = result.board;

    result = runAction("special-conditions", 5, board, "checkup");
    expect(result.correct).toBe(true);
    expect(result.board.opponentActive?.conditions).toContain("sleep");
    expect(result.board.lastCoinFlip).toBe("tails");
    board = result.board;

    result = runAction("special-conditions", 6, board, "opponent-paralyzed");
    expect(result.correct).toBe(true);
    board = result.board;

    result = runAction("special-conditions", 7, board, "checkup");
    expect(result.correct).toBe(true);
    expect(result.board.opponentActive?.conditions).not.toContain("paralyzed");
    board = result.board;

    result = runAction("special-conditions", 8, board, "confusion-check");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.hp).toBe(40);
    expect(result.board.flags.confusionChecked).toBe(true);
    expect(result.board.lastCoinFlip).toBe("tails");
    expect(result.completed).toBe(true);
  });

  it("sequences Item before Supporter, attaches a Tool, and plays a Stadium", () => {
    let board = createInitialBoard("trainer-sequencing");
    expect(board.hand.map((card) => card.kind)).toEqual([
      "item",
      "supporter",
      "tool",
      "stadium",
    ]);

    let result = runAction("trainer-sequencing", 0, board, "hand-supporter");
    expect(result.correct).toBe(false);
    result = runAction("trainer-sequencing", 0, board, "hand-item");
    expect(result.correct).toBe(true);
    expect(result.board.flags.itemUsed).toBe(true);
    expect(result.board.hand.some((card) => card.kind === "item")).toBe(false);
    board = result.board;

    result = runAction("trainer-sequencing", 1, board, "hand-tool");
    expect(result.correct).toBe(false);
    result = runAction("trainer-sequencing", 1, board, "hand-supporter");
    expect(result.correct).toBe(true);
    expect(result.board.flags.supporterUsed).toBe(true);
    board = result.board;

    result = runAction("trainer-sequencing", 2, board, "hand-stadium");
    expect(result.correct).toBe(false);
    result = runAction("trainer-sequencing", 2, board, "hand-tool");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.tool).toBe("Brave Charm");
    expect(result.board.flags.toolAttached).toBe(true);
    board = result.board;

    result = runAction("trainer-sequencing", 3, board, "hand-stadium");
    expect(result.correct).toBe(true);
    expect(result.board.stadium).toBe("Artazon");
    expect(result.board.flags.stadiumPlayed).toBe(true);
    expect(result.completed).toBe(true);
  });

  it("applies Weakness to a 2-Prize ex and takes the final Prize Cards", () => {
    let board = createInitialBoard("prize-race");
    expect(board.opponentActive?.name).toBe("Gyarados ex");
    expect(board.opponentActive?.hp).toBe(180);
    expect(board.prizes.player).toBe(2);

    let result = runAction("prize-race", 0, board, "playerAttack");
    expect(result.correct).toBe(false);
    result = runAction("prize-race", 0, board, "opponentWeakness");
    expect(result.correct).toBe(true);
    expect(result.board.flags.weaknessChecked).toBe(true);
    board = result.board;

    result = runAction("prize-race", 1, board, "prizes");
    expect(result.correct).toBe(false);
    result = runAction("prize-race", 1, board, "playerAttack");
    expect(result.correct).toBe(true);
    expect(result.board.opponentActive?.hp).toBe(0);
    expect(result.board.prizes.player).toBe(2);
    board = result.board;

    result = runAction("prize-race", 2, board, "playerAttack");
    expect(result.correct).toBe(false);
    result = runAction("prize-race", 2, board, "prizes");
    expect(result.correct).toBe(true);
    expect(result.board.prizes.player).toBe(0);
    expect(result.board.flags.matchClosed).toBe(true);
    expect(result.completed).toBe(true);
  });

  it("powers up a benched backup, survives a knockout, and promotes it to Active", () => {
    let board = createInitialBoard("bench-setup");

    let result = runAction("bench-setup", 0, board, "hand-energy");
    expect(result.correct).toBe(false);
    result = runAction("bench-setup", 0, board, "hand-tynamo");
    expect(result.correct).toBe(true);
    expect(result.board.playerBench.some((slot) => slot?.id === "tynamo")).toBe(true);
    board = result.board;

    result = runAction("bench-setup", 1, board, "hand-tynamo");
    expect(result.correct).toBe(false);
    result = runAction("bench-setup", 1, board, "hand-energy");
    expect(result.correct).toBe(true);
    const benched = result.board.playerBench.find((slot) => slot?.id === "tynamo");
    expect(benched?.energy).toEqual(["lightning"]);
    board = result.board;

    result = runAction("bench-setup", 2, board, "playerAttack");
    expect(result.correct).toBe(false);
    result = runAction("bench-setup", 2, board, "opponentAttack");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.hp).toBe(0);
    expect(result.board.flags.activeKnockedOut).toBe(true);
    board = result.board;

    result = runAction("bench-setup", 3, board, "playerActive");
    expect(result.correct).toBe(false);
    result = runAction("bench-setup", 3, board, "bench-tynamo");
    expect(result.correct).toBe(true);
    expect(result.board.playerActive?.id).toBe("tynamo");
    expect(result.board.playerActive?.energy).toEqual(["lightning"]);
    expect(result.board.flags.backupPromoted).toBe(true);
    expect(result.completed).toBe(true);
  });
});
