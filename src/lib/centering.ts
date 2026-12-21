export type GuideKey =
  | "outerLeft"
  | "innerLeft"
  | "innerRight"
  | "outerRight"
  | "outerTop"
  | "innerTop"
  | "innerBottom"
  | "outerBottom";

export type GuideLayer = "outer" | "inner";
export type GuideAxis = "x" | "y";

export type GuidePositions = Record<GuideKey, number>;

export type CardSide = "front" | "back";

export type CardPreset = {
  id: CardSide;
  label: string;
  ratioLabel: string;
  cssAspect: string;
};

export type GuideMeta = {
  key: GuideKey;
  label: string;
  axis: GuideAxis;
  layer: GuideLayer;
};

export const MIN_GUIDE_GAP = 4;

export const DEFAULT_GUIDES: GuidePositions = {
  outerLeft: 6,
  innerLeft: 12,
  innerRight: 88,
  outerRight: 94,
  outerTop: 6,
  innerTop: 12,
  innerBottom: 88,
  outerBottom: 94,
};

export const CARD_PRESETS: Record<CardSide, CardPreset> = {
  front: {
    id: "front",
    label: "Front",
    ratioLabel: "63 : 88",
    cssAspect: "63 / 88",
  },
  back: {
    id: "back",
    label: "Back",
    ratioLabel: "60 : 84",
    cssAspect: "60 / 84",
  },
};

export const GUIDE_META: readonly GuideMeta[] = [
  { key: "outerLeft", label: "Outer left edge guide", axis: "x", layer: "outer" },
  { key: "innerLeft", label: "Inner left border guide", axis: "x", layer: "inner" },
  { key: "innerRight", label: "Inner right border guide", axis: "x", layer: "inner" },
  { key: "outerRight", label: "Outer right edge guide", axis: "x", layer: "outer" },
  { key: "outerTop", label: "Outer top edge guide", axis: "y", layer: "outer" },
  { key: "innerTop", label: "Inner top border guide", axis: "y", layer: "inner" },
  { key: "innerBottom", label: "Inner bottom border guide", axis: "y", layer: "inner" },
  { key: "outerBottom", label: "Outer bottom edge guide", axis: "y", layer: "outer" },
];

const GUIDE_ORDER_X: readonly GuideKey[] = [
  "outerLeft",
  "innerLeft",
  "innerRight",
  "outerRight",
];
const GUIDE_ORDER_Y: readonly GuideKey[] = [
  "outerTop",
  "innerTop",
  "innerBottom",
  "outerBottom",
];

export type CenteringRatios = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type GradeEstimate = {
  worst: number;
  grade: 10 | 9 | 8 | 7 | null;
  label: string;
};

export function freshGuides(): GuidePositions {
  return { ...DEFAULT_GUIDES };
}

export function guideMeta(key: GuideKey): GuideMeta {
  const meta = GUIDE_META.find((item) => item.key === key);
  if (!meta) throw new Error(`Unknown guide: ${key}`);
  return meta;
}

export function isOuterGuide(key: GuideKey): boolean {
  return guideMeta(key).layer === "outer";
}

/** Clamp one guide so the order (outer < inner < inner < outer) and minimum gap never break. */
export function clampGuidePosition(
  guides: GuidePositions,
  key: GuideKey,
  requested: number,
): GuidePositions {
  const meta = guideMeta(key);
  const order = meta.axis === "x" ? GUIDE_ORDER_X : GUIDE_ORDER_Y;
  const index = order.indexOf(key);
  const value = Number.isFinite(requested) ? requested : guides[key];
  const prevKey = index > 0 ? order[index - 1] : undefined;
  const nextKey = index >= 0 && index < order.length - 1 ? order[index + 1] : undefined;
  const min = prevKey ? guides[prevKey] + MIN_GUIDE_GAP : 0;
  const max = nextKey ? guides[nextKey] - MIN_GUIDE_GAP : 100;
  return { ...guides, [key]: Math.min(max, Math.max(min, value)) };
}

function splitRatio(firstGap: number, secondGap: number): { first: number; second: number } {
  const a = Math.max(0, firstGap);
  const b = Math.max(0, secondGap);
  const total = a + b;
  if (total <= 0) return { first: 50, second: 50 };
  const first = Math.round((a / total) * 100);
  return { first, second: 100 - first };
}

/** Live integer percentages for left/right and top/bottom outer-to-inner gaps. */
export function centeringRatios(guides: GuidePositions): CenteringRatios {
  const horizontal = splitRatio(guides.innerLeft - guides.outerLeft, guides.outerRight - guides.innerRight);
  const vertical = splitRatio(guides.innerTop - guides.outerTop, guides.outerBottom - guides.innerBottom);
  return {
    left: horizontal.first,
    right: horizontal.second,
    top: vertical.first,
    bottom: vertical.second,
  };
}

/** Grading estimate from the worst side of either axis using front centering thresholds. */
export function gradeCentering(ratios: CenteringRatios): GradeEstimate {
  const worst = Math.max(ratios.left, ratios.right, ratios.top, ratios.bottom);
  if (worst <= 55) return { worst, grade: 10, label: "Gem Mint (10) contender" };
  if (worst <= 60) return { worst, grade: 9, label: "Mint (9) contender" };
  if (worst <= 65) return { worst, grade: 8, label: "Near Mint-Mint (8)" };
  if (worst <= 70) return { worst, grade: 7, label: "Near Mint (7)" };
  return { worst, grade: null, label: "Off-Center (< 7)" };
}

export type GradingCompanyId = "PSA" | "BGS" | "SGC";

export type CompanyGradeTier = "top" | "premium" | "mid" | "low" | "below";

export type CompanyGradeEstimate = {
  id: GradingCompanyId;
  name: string;
  subtitle?: string;
  grade: string;
  tier: CompanyGradeTier;
};

type CompanyGradeRule = {
  max: number;
  grade: string;
  tier: CompanyGradeTier;
};

const COMPANY_META: readonly { id: GradingCompanyId; name: string; subtitle?: string }[] = [
  { id: "PSA", name: "PSA" },
  { id: "BGS", name: "BGS", subtitle: "Beckett" },
  { id: "SGC", name: "SGC" },
];

const COMPANY_RULES: Record<GradingCompanyId, Record<CardSide, readonly CompanyGradeRule[]>> = {
  PSA: {
    front: [
      { max: 55, grade: "Gem Mint 10", tier: "top" },
      { max: 60, grade: "Mint 9", tier: "premium" },
      { max: 65, grade: "NM-MT 8", tier: "mid" },
      { max: 70, grade: "NM 7", tier: "low" },
      { max: Infinity, grade: "Below 7", tier: "below" },
    ],
    back: [
      { max: 75, grade: "Gem Mint 10", tier: "top" },
      { max: 90, grade: "Mint 9 / NM-MT 8", tier: "premium" },
      { max: Infinity, grade: "Below 8", tier: "below" },
    ],
  },
  BGS: {
    front: [
      { max: 50, grade: "Black Label 10", tier: "top" },
      { max: 55, grade: "Gem Mint 9.5", tier: "premium" },
      { max: 60, grade: "Mint 9", tier: "premium" },
      { max: 65, grade: "NM-MT+ 8.5", tier: "mid" },
      { max: Infinity, grade: "Below 8.5", tier: "below" },
    ],
    back: [
      { max: 55, grade: "Black Label 10", tier: "top" },
      { max: 70, grade: "Gem Mint 9.5", tier: "premium" },
      { max: 80, grade: "Mint 9", tier: "premium" },
      { max: 90, grade: "NM-MT+ 8.5", tier: "mid" },
      { max: Infinity, grade: "Below 8.5", tier: "below" },
    ],
  },
  SGC: {
    front: [
      { max: 50, grade: "Pristine 10", tier: "top" },
      { max: 60, grade: "Mint 9", tier: "premium" },
      { max: 65, grade: "NM-MT 8", tier: "mid" },
      { max: 70, grade: "NM 7", tier: "low" },
      { max: Infinity, grade: "Below 7", tier: "below" },
    ],
    back: [
      { max: 55, grade: "Pristine 10", tier: "top" },
      { max: 60, grade: "Mint 9", tier: "premium" },
      { max: 65, grade: "NM-MT 8", tier: "mid" },
      { max: 70, grade: "NM 7", tier: "low" },
      { max: Infinity, grade: "Below 7", tier: "below" },
    ],
  },
};

/** Maps the worst-side centering ratio to PSA, BGS, and SGC thresholds for the selected side. */
export function gradeByCompany(
  ratios: CenteringRatios,
  side: CardSide,
): CompanyGradeEstimate[] {
  const worst = Math.max(ratios.left, ratios.right, ratios.top, ratios.bottom);
  return COMPANY_META.map((company) => {
    const rule = COMPANY_RULES[company.id][side].find((item) => worst <= item.max);
    if (!rule) throw new Error(`Missing grading rule for ${company.id}`);
    return {
      ...company,
      grade: rule.grade,
      tier: rule.tier,
    };
  });
}

/** Self-contained SVG mock card; outer and inner rectangles align with DEFAULT_GUIDES. */
export function createSampleCardDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 880">
  <defs>
    <linearGradient id="body" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1c2942"/>
      <stop offset="0.55" stop-color="#162033"/>
      <stop offset="1" stop-color="#0b1322"/>
    </linearGradient>
    <linearGradient id="art" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0e7490"/>
      <stop offset="0.5" stop-color="#4f46e5"/>
      <stop offset="1" stop-color="#7c3aed"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="62%">
      <stop offset="0" stop-color="#67e8f9" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#67e8f9" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="630" height="880" fill="transparent"/>
  <rect x="37.8" y="52.8" width="554.4" height="774.4" rx="30" fill="url(#body)" stroke="#dbe4f0" stroke-width="5"/>
  <rect x="75.6" y="105.6" width="478.8" height="668.8" rx="20" fill="#0c1423" stroke="#94a3b8" stroke-width="4"/>
  <rect x="104" y="142" width="422" height="326" rx="16" fill="url(#art)" stroke="#64748b" stroke-width="3"/>
  <rect x="104" y="142" width="422" height="326" rx="16" fill="url(#glow)"/>
  <circle cx="315" cy="294" r="96" fill="#f8fafc" fill-opacity="0.94"/>
  <circle cx="315" cy="294" r="42" fill="#0f766e"/>
  <path d="M219 294h72M339 294h72" stroke="#0f766e" stroke-width="24" stroke-linecap="round"/>
  <circle cx="315" cy="294" r="21" fill="#f8fafc"/>
  <circle cx="315" cy="294" r="10" fill="#172033"/>
  <text x="315" y="530" text-anchor="middle" fill="#f8fafc" font-family="Trebuchet MS, Arial, sans-serif" font-size="42" font-weight="700" letter-spacing="4">SAMPLE CARD</text>
  <text x="315" y="574" text-anchor="middle" fill="#94a3b8" font-family="Trebuchet MS, Arial, sans-serif" font-size="20" letter-spacing="3">META HUB · CENTER TEST</text>
  <rect x="150" y="622" width="330" height="1.5" fill="#334155"/>
  <text x="150" y="672" fill="#cbd5e1" font-family="Trebuchet MS, Arial, sans-serif" font-size="19" letter-spacing="1.5">ALIGNMENT MOCK</text>
  <text x="480" y="672" text-anchor="end" fill="#67e8f9" font-family="Trebuchet MS, Arial, sans-serif" font-size="19" font-weight="700">001 / 999</text>
  <text x="150" y="710" fill="#64748b" font-family="Trebuchet MS, Arial, sans-serif" font-size="15">Use the dashed outer guides and accent inner guides</text>
  <text x="150" y="736" fill="#64748b" font-family="Trebuchet MS, Arial, sans-serif" font-size="15">to estimate left/right and top/bottom centering.</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
