import { describe, expect, it } from "vitest";

import {
  extractCardName,
  extractCardNumber,
  getCardNameCrop,
  getCardNumberCrop,
  isScanNameConfident,
  matchesCardNumber,
  prioritizeCardsByNumber,
} from "@/lib/card-scan";

describe("card scan name extraction", () => {
  it("pulls the printed card name from the top strip and removes HP", () => {
    expect(extractCardName("Charizard HP 120\nStage 2\nEvolves from Charmeleon")).toBe("Charizard");
  });

  it("cleans noisy punctuation, numbers, and OCR spacing", () => {
    expect(extractCardName("  PIKACHU   H.P. 70  ")).toBe("PIKACHU");
    expect(extractCardName("~ Blastoise HP120 | Stage 2 ~")).toBe("Blastoise");
  });

  it("keeps legitimate name punctuation and accents", () => {
    expect(extractCardName("Farfetch'd 60 HP")).toBe("Farfetch'd");
    expect(extractCardName("Flabébé HP 40")).toBe("Flabébé");
    expect(extractCardName("Mr. Mime 90 HP")).toBe("Mr. Mime");
  });

  it("preserves card-name suffixes after HP cleanup", () => {
    expect(extractCardName("Charizard ex HP 330")).toBe("Charizard ex");
    expect(extractCardName("Mew VMAX HP 310")).toBe("Mew VMAX");
  });

  it("skips category labels and noise lines", () => {
    expect(extractCardName("STAGE 2\nEvolves from Charmeleon\nCharizard HP 120")).toBe("Charizard");
    expect(extractCardName("HP 120\n###\n")).toBe("");
  });
});

describe("card scan number extraction", () => {
  it("pulls a printed card number from the bottom corner text", () => {
    expect(extractCardNumber("ILLUS. 025/165")).toBe("025/165");
    expect(extractCardNumber("No. 123 / 198")).toBe("123/198");
  });

  it("fixes common OCR digit confusions and supports prefixed numbers", () => {
    expect(extractCardNumber("O25/165")).toBe("025/165");
    expect(extractCardNumber("I23/198")).toBe("123/198");
    expect(extractCardNumber("TG01/TG30")).toBe("TG01/TG30");
  });

  it("returns an empty hint when no card number is readable", () => {
    expect(extractCardNumber("Pikachu 60 HP")).toBe("");
    expect(extractCardNumber("")).toBe("");
    expect(extractCardNumber("2024/2025")).toBe("");
  });
});

describe("card number result prioritization", () => {
  const cards = [
    { id: "a", localId: "1", name: "Pikachu" },
    { id: "b", localId: "025", name: "Pikachu" },
    { id: "c", localId: "58", name: "Pikachu" },
    { id: "d", localId: "TG01", name: "Pikachu" },
  ];

  it("matches localIds regardless of leading zeros", () => {
    expect(matchesCardNumber("025", "25/165")).toBe(true);
    expect(matchesCardNumber("25", "025/165")).toBe(true);
    expect(matchesCardNumber("TG01", "tg1/tg30")).toBe(true);
    expect(matchesCardNumber("58", "025/165")).toBe(false);
  });

  it("moves matching artwork to the top while keeping all results available", () => {
    expect(prioritizeCardsByNumber(cards, "025/165").map((card) => card.localId)).toEqual([
      "025",
      "1",
      "58",
      "TG01",
    ]);
  });

  it("leaves the original order when the hint is missing or has no matches", () => {
    expect(prioritizeCardsByNumber(cards, "").map((card) => card.localId)).toEqual([
      "1",
      "025",
      "58",
      "TG01",
    ]);
    expect(prioritizeCardsByNumber(cards, "999/999").map((card) => card.localId)).toEqual([
      "1",
      "025",
      "58",
      "TG01",
    ]);
  });
});

describe("card scan crop and confidence", () => {
  it("focuses on the top name band and lower corner band of the uploaded image", () => {
    const crop = getCardNameCrop(1000, 1400);
    expect(crop).toEqual({ sx: 40, sy: 28, sw: 920, sh: 378 });
    expect(crop.sx + crop.sw).toBeLessThanOrEqual(1000);
    expect(crop.sy + crop.sh).toBeLessThan(1400);

    const numberCrop = getCardNumberCrop(1000, 1400);
    expect(numberCrop).toEqual({ sx: 30, sy: 1176, sw: 940, sh: 182 });
    expect(numberCrop.sx + numberCrop.sw).toBeLessThanOrEqual(1000);
    expect(numberCrop.sy + numberCrop.sh).toBeLessThan(1400);
  });

  it("only marks confident reads when both name and OCR confidence pass", () => {
    expect(isScanNameConfident("Charizard", 82)).toBe(true);
    expect(isScanNameConfident("Charizard", 30)).toBe(false);
    expect(isScanNameConfident("Al", 99)).toBe(false);
    expect(isScanNameConfident("", 99)).toBe(false);
  });
});
