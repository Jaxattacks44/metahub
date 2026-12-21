import { describe, expect, it } from "vitest";

import {
  CARD_PRESETS,
  DEFAULT_GUIDES,
  MIN_GUIDE_GAP,
  centeringRatios,
  clampGuidePosition,
  createSampleCardDataUrl,
  freshGuides,
  gradeByCompany,
  gradeCentering,
  type CardSide,
  type CenteringRatios,
  type GradingCompanyId,
  type GuidePositions,
} from "@/lib/centering";

function guides(overrides: Partial<GuidePositions> = {}): GuidePositions {
  return { ...DEFAULT_GUIDES, ...overrides };
}

function companyGrade(
  worst: number,
  side: CardSide,
  id: GradingCompanyId,
): string | undefined {
  const ratios: CenteringRatios = { left: worst, right: 100 - worst, top: 50, bottom: 50 };
  return gradeByCompany(ratios, side).find((item) => item.id === id)?.grade;
}

function expectThresholds(
  company: GradingCompanyId,
  side: CardSide,
  cases: readonly [number, string][],
) {
  for (const [worst, expected] of cases) {
    expect(companyGrade(worst, side, company)).toBe(expected);
  }
}

describe("centering measurements", () => {
  it("reports an even 50/50 split for the default symmetric guides", () => {
    expect(centeringRatios(freshGuides())).toEqual({
      left: 50,
      right: 50,
      top: 50,
      bottom: 50,
    });
  });

  it("calculates left/right and top/bottom ratios from outer-to-inner gaps", () => {
    const ratios = centeringRatios(
      guides({
        outerLeft: 10,
        innerLeft: 22,
        innerRight: 80,
        outerRight: 90,
        outerTop: 8,
        innerTop: 25,
        innerBottom: 79,
        outerBottom: 92,
      }),
    );
    expect(ratios).toEqual({ left: 55, right: 45, top: 57, bottom: 43 });
  });

  it("uses the worst side across both axes for the grade estimate", () => {
    expect(gradeCentering({ left: 55, right: 45, top: 50, bottom: 50 }).label).toBe(
      "Gem Mint (10) contender",
    );
    expect(gradeCentering({ left: 55, right: 45, top: 60, bottom: 40 }).label).toBe(
      "Mint (9) contender",
    );
    expect(gradeCentering({ left: 65, right: 35, top: 50, bottom: 50 }).label).toBe(
      "Near Mint-Mint (8)",
    );
    expect(gradeCentering({ left: 50, right: 50, top: 50, bottom: 70 }).label).toBe(
      "Near Mint (7)",
    );
    expect(gradeCentering({ left: 50, right: 50, top: 50, bottom: 71 }).label).toBe(
      "Off-Center (< 7)",
    );
  });

  it("clamps guides to keep the outer-inner-inner-outer order and minimum gaps", () => {
    const next = clampGuidePosition(freshGuides(), "outerLeft", 50);
    expect(next.outerLeft).toBe(DEFAULT_GUIDES.innerLeft - MIN_GUIDE_GAP);
    const inner = clampGuidePosition(freshGuides(), "innerLeft", -50);
    expect(inner.innerLeft).toBe(DEFAULT_GUIDES.outerLeft + MIN_GUIDE_GAP);
    const far = clampGuidePosition(freshGuides(), "outerBottom", 200);
    expect(far.outerBottom).toBe(100);
  });

  it("provides front and back ratio presets and a loadable SVG sample card", () => {
    expect(CARD_PRESETS.front.cssAspect).toBe("63 / 88");
    expect(CARD_PRESETS.back.cssAspect).toBe("60 / 84");
    expect(createSampleCardDataUrl()).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
  });

  it("maps front centering thresholds for PSA, BGS, and SGC", () => {
    expectThresholds("PSA", "front", [
      [55, "Gem Mint 10"],
      [60, "Mint 9"],
      [65, "NM-MT 8"],
      [70, "NM 7"],
      [71, "Below 7"],
    ]);
    expectThresholds("BGS", "front", [
      [50, "Black Label 10"],
      [55, "Gem Mint 9.5"],
      [60, "Mint 9"],
      [65, "NM-MT+ 8.5"],
      [66, "Below 8.5"],
    ]);
    expectThresholds("SGC", "front", [
      [50, "Pristine 10"],
      [60, "Mint 9"],
      [65, "NM-MT 8"],
      [70, "NM 7"],
      [71, "Below 7"],
    ]);
  });

  it("maps back centering thresholds for PSA, BGS, and SGC", () => {
    expectThresholds("PSA", "back", [
      [75, "Gem Mint 10"],
      [90, "Mint 9 / NM-MT 8"],
      [91, "Below 8"],
    ]);
    expectThresholds("BGS", "back", [
      [55, "Black Label 10"],
      [70, "Gem Mint 9.5"],
      [80, "Mint 9"],
      [90, "NM-MT+ 8.5"],
      [91, "Below 8.5"],
    ]);
    expectThresholds("SGC", "back", [
      [55, "Pristine 10"],
      [60, "Mint 9"],
      [65, "NM-MT 8"],
      [70, "NM 7"],
      [71, "Below 7"],
    ]);
  });
});
