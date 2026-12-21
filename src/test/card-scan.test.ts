import { describe, expect, it } from "vitest";

import { extractCardName, getCardNameCrop, isScanNameConfident } from "@/lib/card-scan";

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

describe("card scan crop and confidence", () => {
  it("focuses on the top name band of the uploaded image", () => {
    const crop = getCardNameCrop(1000, 1400);
    expect(crop).toEqual({ sx: 40, sy: 28, sw: 920, sh: 378 });
    expect(crop.sx + crop.sw).toBeLessThanOrEqual(1000);
    expect(crop.sy + crop.sh).toBeLessThan(1400);
  });

  it("only marks confident reads when both name and OCR confidence pass", () => {
    expect(isScanNameConfident("Charizard", 82)).toBe(true);
    expect(isScanNameConfident("Charizard", 30)).toBe(false);
    expect(isScanNameConfident("Al", 99)).toBe(false);
    expect(isScanNameConfident("", 99)).toBe(false);
  });
});
