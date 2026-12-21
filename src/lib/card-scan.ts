export type ScanProgress = {
  progress: number;
  status: string;
};

export type CardScanResult = {
  name: string;
  cardNumber: string;
  rawText: string;
  confidence: number;
  sure: boolean;
};

export type CardNameCrop = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
};

export type CardNumberCrop = CardNameCrop;

const MIN_SCAN_CONFIDENCE = 55;
const MAX_CANDIDATE_LENGTH = 36;
const MAX_CANDIDATE_WORDS = 5;

const CATEGORY_ONLY = new Set([
  "basic",
  "stage",
  "stage 1",
  "stage 2",
  "stage1",
  "stage2",
  "vmax",
  "vstar",
  "trainer",
  "supporter",
  "stadium",
  "item",
  "pokemon tool",
  "energy",
  "hp",
  "h p",
]);

const NOISE_PATTERNS = [
  /\bevolves\s+from\b/i,
  /\bweakness\b/i,
  /\bresistance\b/i,
  /\bretreat\b/i,
  /\bability\b/i,
  /\bstage\s*[12]\b/i,
  /\bput\s+\d+\b/i,
  /\bdiscard\b/i,
  /\bflip\s+a\s+coin\b/i,
];

/** The top band of the photo where the printed card name and HP sit. */
export function getCardNameCrop(width: number, height: number): CardNameCrop {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  return {
    sx: Math.round(safeWidth * 0.04),
    sy: Math.round(safeHeight * 0.02),
    sw: Math.max(1, Math.round(safeWidth * 0.92)),
    sh: Math.max(1, Math.round(safeHeight * 0.27)),
  };
}

/** The lower band spanning the printed number corners on the bottom-left and bottom-right. */
export function getCardNumberCrop(width: number, height: number): CardNumberCrop {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  return {
    sx: Math.round(safeWidth * 0.03),
    sy: Math.round(safeHeight * 0.84),
    sw: Math.max(1, Math.round(safeWidth * 0.94)),
    sh: Math.max(1, Math.round(safeHeight * 0.13)),
  };
}

function cleanCandidateLine(line: string): string {
  const cleaned = line
    .normalize("NFKC")
    .replace(/[’‘`´]/g, "'")
    .replace(/[–—−]/g, "-")
    .replace(/\bH\s*\.?\s*P\s*\.?\s*[:.]?\s*[0-9OolISBs]{2,4}\b/gi, " ")
    .replace(/\bHP\s*[0-9OolISBs]{2,4}\b/gi, " ")
    .replace(/\s*\b(?:stage\s*[12]|basic)\b.*$/i, " ")
    .replace(/\s*\bevolves\s+from\b.*$/i, " ")
    .replace(/\b\d{1,4}\s*\/\s*\d{1,4}\b/g, " ")
    .replace(/\b\d+(?:[.,]\d+)?\b/g, " ")
    .replace(/[^\p{L}\p{N}'.\-\s]/gu, " ")
    .replace(/\bH\s*\.?\s*P\s*\.?\b/gi, " ")
    .replace(/\s*H\s*\.?\s*P\s*\.?\s*$/i, " ")
    .replace(/\s+/g, " ")
    .replace(/[-.]{2,}/g, " ")
    .replace(/^[\s'.-]+|[\s'.-]+$/g, "")
    .trim();

  return cleaned;
}

function isPlausibleCardName(candidate: string): boolean {
  if (candidate.length < 2 || candidate.length > MAX_CANDIDATE_LENGTH) return false;
  if (candidate.split(/\s+/).length > MAX_CANDIDATE_WORDS) return false;

  const letters = candidate.match(/\p{L}/gu) ?? [];
  if (letters.length < 2) return false;

  const compactLength = candidate.replace(/\s/g, "").length;
  if (letters.length / Math.max(1, compactLength) < 0.55) return false;

  const lower = candidate.toLowerCase();
  if (CATEGORY_ONLY.has(lower)) return false;
  if (NOISE_PATTERNS.some((pattern) => pattern.test(candidate))) return false;
  if (/^[a-z]{1,2}$/i.test(candidate)) return false;
  if (/(.)\1{3,}/u.test(candidate)) return false;

  return true;
}

function scoreCandidate(candidate: string, index: number): number {
  const words = candidate.split(/\s+/).length;
  let score = 50 - index * 7;
  if (words >= 1 && words <= 4) score += 8;
  if (/^\p{Lu}/u.test(candidate)) score += 6;
  if (candidate.length >= 4 && candidate.length <= 22) score += 4;
  if (/\b(?:ex|gx|v|vmax|vstar)$/i.test(candidate)) score += 2;
  return score;
}

/** Extracts the most likely printed card name from OCR text. */
export function extractCardName(ocrText: string): string {
  const candidates = String(ocrText ?? "")
    .split(/\r?\n/)
    .map(cleanCandidateLine)
    .filter(isPlausibleCardName);

  if (candidates.length === 0) return "";

  const best = candidates
    .map((candidate, index) => ({
      candidate,
      score: scoreCandidate(candidate, index),
    }))
    .sort((a, b) => b.score - a.score)[0];

  return best?.candidate ?? "";
}

const NUMERIC_CARD_NUMBER_PATTERN =
  /(?:^|[^A-Za-z0-9])([0-9OoIl|]{1,3})\s*[/\\]\s*([0-9OoIl|]{1,3})(?![A-Za-z0-9])/;
const PREFIXED_CARD_NUMBER_PATTERN =
  /(?:^|[^A-Za-z0-9])((?:[A-HJ-NP-Z]{2,4})[0-9OoIl|]{1,3})\s*[/\\]\s*((?:[A-HJ-NP-Z]{2,4})[0-9OoIl|]{1,3})(?![A-Za-z0-9])/i;

function cleanOcrDigits(digits: string): string {
  return digits.replace(/[Oo]/g, "0").replace(/[Il|]/g, "1");
}

function isPlausibleNumberHalf(value: string): boolean {
  const numericPart = value.match(/\d+$/)?.[0] ?? "";
  return numericPart.length > 0 && Number.parseInt(numericPart, 10) > 0;
}

function parseNumericNumberMatch(match: RegExpMatchArray | null): string {
  if (!match) return "";
  const numerator = cleanOcrDigits(match[1] ?? "");
  const total = cleanOcrDigits(match[2] ?? "");
  if (!isPlausibleNumberHalf(numerator) || !isPlausibleNumberHalf(total)) return "";
  return `${numerator}/${total}`;
}

function parsePrefixedNumberMatch(match: RegExpMatchArray | null): string {
  if (!match) return "";
  const cleanHalf = (token: string): string => {
    const parts = /^([A-Z]+)([0-9OoIl|]+)$/.exec(token.toUpperCase());
    if (!parts) return "";
    const digits = cleanOcrDigits(parts[2] ?? "");
    return isPlausibleNumberHalf(digits) ? `${parts[1] ?? ""}${digits}` : "";
  };
  const numerator = cleanHalf(match[1] ?? "");
  const total = cleanHalf(match[2] ?? "");
  return numerator && total ? `${numerator}/${total}` : "";
}

/** Extracts a printed set number such as 025/165 from the bottom-corner OCR text. */
export function extractCardNumber(ocrText: string): string {
  const text = String(ocrText ?? "").normalize("NFKC");
  const numeric = parseNumericNumberMatch(text.match(NUMERIC_CARD_NUMBER_PATTERN));
  if (numeric) return numeric;
  return parsePrefixedNumberMatch(text.match(PREFIXED_CARD_NUMBER_PATTERN));
}

function canonicalCardId(value: string): string {
  const first =
    String(value ?? "")
      .normalize("NFKC")
      .trim()
      .toUpperCase()
      .replace(/^#/, "")
      .split("/")[0] ?? "";
  const compact = first.replace(/\s+/g, "");
  const parts = /^([A-Z]*?)0*([0-9]+)$/.exec(compact);
  if (!parts) return compact;
  return `${parts[1] ?? ""}${parts[2] ?? ""}`;
}

/** Compares a TCGdex localId with a detected card number, ignoring leading zeros. */
export function matchesCardNumber(localId: string, cardNumber: string): boolean {
  const target = canonicalCardId(cardNumber);
  const candidate = canonicalCardId(localId);
  return Boolean(target && candidate && target === candidate);
}

/** Moves cards whose localId matches the scanned number to the top, preserving the rest. */
export function prioritizeCardsByNumber<T extends { localId?: string | null }>(
  cards: readonly T[],
  cardNumber: string,
): T[] {
  if (!cardNumber.trim()) return [...cards];
  const matches: T[] = [];
  const rest: T[] = [];
  for (const card of cards) {
    if (matchesCardNumber(card.localId ?? "", cardNumber)) matches.push(card);
    else rest.push(card);
  }
  return matches.length > 0 ? [...matches, ...rest] : [...cards];
}

export function isScanNameConfident(name: string, confidence: number): boolean {
  return name.trim().length >= 3 && Number.isFinite(confidence) && confidence >= MIN_SCAN_CONFIDENCE;
}

function statusLabel(status: string, phase: "name" | "number" = "name"): string {
  const lower = status.toLowerCase();
  if (lower.includes("recognizing")) {
    return phase === "number" ? "Checking card number..." : "Reading card name...";
  }
  if (lower.includes("loading language")) return "Loading card reader...";
  if (lower.includes("initializing api")) return "Preparing card reader...";
  if (lower.includes("loading tesseract core") || lower.includes("initializing tesseract")) {
    return "Starting scanner...";
  }
  return "Scanning card...";
}

function weightedProgress(
  status: string,
  fraction: number,
  phase: "name" | "number" = "name",
): number {
  const value = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  const lower = status.toLowerCase();
  if (lower.includes("recognizing")) {
    return phase === "number" ? 82 + value * 16 : 55 + value * 24;
  }
  if (lower.includes("loading language") || lower.includes("initializing api")) {
    return 28 + value * 32;
  }
  return 10 + value * 18;
}

function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose a photo file, such as JPG, PNG, or WebP."));
      return;
    }

    const url = URL.createObjectURL(file);
    const image = new Image();
    const cleanup = () => URL.revokeObjectURL(url);

    image.onload = () => {
      cleanup();
      resolve(image);
    };
    image.onerror = () => {
      cleanup();
      reject(new Error("That photo couldn't be opened. Try another image or type the name above."));
    };
    image.decoding = "async";
    image.src = url;
  });
}

function createCropCanvas(
  image: HTMLImageElement,
  crop: CardNameCrop,
  minWidth: number,
  maxWidth: number,
): HTMLCanvasElement {
  let scale = 1;
  if (crop.sw > maxWidth) scale = maxWidth / crop.sw;
  else if (crop.sw < minWidth) scale = minWidth / crop.sw;

  const width = Math.max(1, Math.round(crop.sw * scale));
  const height = Math.max(1, Math.round(crop.sh * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("This browser couldn't prepare the card image.");
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);

  // Boost contrast on a grayscale crop so small printed text reads more reliably.
  try {
    const pixels = context.getImageData(0, 0, width, height);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i] ?? 0;
      const green = data[i + 1] ?? 0;
      const blue = data[i + 2] ?? 0;
      const gray = Math.round(0.299 * red + 0.587 * green + 0.114 * blue);
      const boosted = Math.max(0, Math.min(255, (gray - 128) * 1.25 + 128));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
      data[i + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
  } catch {
    // Pixel access can be unavailable in some embedded browsers; OCR the crop as-is.
  }

  return canvas;
}

function imageDimensions(image: HTMLImageElement): { width: number; height: number } {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) {
    throw new Error("That photo couldn't be read. Try another image or type the name above.");
  }
  return { width, height };
}

function createNameCropCanvas(image: HTMLImageElement): HTMLCanvasElement {
  const { width, height } = imageDimensions(image);
  return createCropCanvas(image, getCardNameCrop(width, height), 640, 1000);
}

function createNumberCropCanvas(image: HTMLImageElement): HTMLCanvasElement {
  const { width, height } = imageDimensions(image);
  return createCropCanvas(image, getCardNumberCrop(width, height), 800, 1200);
}

type TesseractValues = {
  createWorker: typeof import("tesseract.js").createWorker;
  OEM: typeof import("tesseract.js").OEM;
  PSM: typeof import("tesseract.js").PSM;
};

type TesseractLog = {
  progress?: number;
  status?: string;
};

function abortError(): Error {
  return new DOMException("Card scan cancelled", "AbortError");
}

type TesseractWorker = Awaited<ReturnType<TesseractValues["createWorker"]>>;

let sharedWorker: Promise<TesseractWorker> | null = null;
let activeLogger: ((message: TesseractLog) => void) | null = null;
let scanQueue: Promise<void> = Promise.resolve();

/** One worker handles one recognize at a time, so scans run one after another. */
function acquireScanLock(): Promise<() => void> {
  let release!: () => void;
  const turn = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = scanQueue;
  scanQueue = previous.then(() => turn);
  return previous.then(() => release);
}

function getSharedWorker(): Promise<TesseractWorker> {
  if (sharedWorker) return sharedWorker;
  const created = (async () => {
    const imported = (await import("tesseract.js")) as unknown as Partial<TesseractValues> & {
      default?: Partial<TesseractValues>;
    };
    const Tesseract = (imported.default ?? imported) as TesseractValues;
    const worker = await Tesseract.createWorker("eng", Tesseract.OEM.LSTM_ONLY, {
      logger: (message: TesseractLog) => activeLogger?.(message),
    });
    await worker.setParameters({
      tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
      user_defined_dpi: "300",
    });
    return worker;
  })();
  sharedWorker = created;
  created.catch(() => {
    if (sharedWorker === created) sharedWorker = null;
  });
  return created;
}

function resetSharedWorker(): void {
  const current = sharedWorker;
  sharedWorker = null;
  void current?.then((worker) => worker.terminate()).catch(() => {});
}

/** Runs local browser OCR on the name strip and lower corner strip to detect name and number. */
export async function scanCardName(
  file: File,
  onProgress?: (update: ScanProgress) => void,
  signal?: AbortSignal,
): Promise<CardScanResult> {
  let lastProgress = 2;
  const report = (progress: number, status: string) => {
    if (signal?.aborted) return;
    lastProgress = Math.max(lastProgress, Math.min(99, Math.round(progress)));
    onProgress?.({ progress: lastProgress, status });
  };

  report(2, "Preparing card photo...");
  const image = await loadImageFile(file);
  if (signal?.aborted) throw abortError();

  const nameCanvas = createNameCropCanvas(image);
  const numberCanvas = createNumberCropCanvas(image);
  report(8, "Starting scanner...");

  let phase: "name" | "number" = "name";
  const releaseLock = await acquireScanLock();
  if (signal?.aborted) {
    releaseLock();
    throw abortError();
  }

  activeLogger = (message: TesseractLog) => {
    const status = message.status ?? "scanning";
    report(weightedProgress(status, message.progress ?? 0, phase), statusLabel(status, phase));
  };
  // Recognition can't be cancelled mid-run, so an abort drops the shared worker; the next scan makes a fresh one.
  const stopWorker = () => resetSharedWorker();
  signal?.addEventListener("abort", stopWorker, { once: true });

  try {
    const worker = await getSharedWorker();
    if (signal?.aborted) throw abortError();
    phase = "name";
    report(55, "Reading card name...");
    const nameResult = await worker.recognize(nameCanvas);
    const rawText = nameResult.data.text ?? "";
    const confidence = Math.round(
      Number.isFinite(nameResult.data.confidence) ? nameResult.data.confidence : 0,
    );
    const name = extractCardName(rawText);
    const sure = isScanNameConfident(name, confidence);

    if (signal?.aborted) throw abortError();
    let cardNumber = "";
    phase = "number";
    report(82, "Checking bottom corners for a card number...");
    try {
      const numberResult = await worker.recognize(numberCanvas);
      cardNumber = extractCardNumber(numberResult.data.text ?? "");
    } catch {
      if (signal?.aborted) throw abortError();
      // The number read is optional; keep the card-name result if this pass fails.
    }

    if (signal?.aborted) throw abortError();
    const finalStatus = cardNumber
      ? "Card name and number found."
      : name
        ? "Card name found."
        : "Scan complete.";
    report(100, finalStatus);

    return { name, cardNumber, rawText, confidence, sure };
  } finally {
    signal?.removeEventListener("abort", stopWorker);
    activeLogger = null;
    releaseLock();
  }
}
