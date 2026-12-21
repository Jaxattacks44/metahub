export type ScanProgress = {
  progress: number;
  status: string;
};

export type CardScanResult = {
  name: string;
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

export function isScanNameConfident(name: string, confidence: number): boolean {
  return name.trim().length >= 3 && Number.isFinite(confidence) && confidence >= MIN_SCAN_CONFIDENCE;
}

function statusLabel(status: string): string {
  const lower = status.toLowerCase();
  if (lower.includes("recognizing")) return "Reading card name...";
  if (lower.includes("loading language")) return "Loading card reader...";
  if (lower.includes("initializing api")) return "Preparing card reader...";
  if (lower.includes("loading tesseract core") || lower.includes("initializing tesseract")) {
    return "Starting scanner...";
  }
  return "Scanning card...";
}

function weightedProgress(status: string, fraction: number): number {
  const value = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  const lower = status.toLowerCase();
  if (lower.includes("recognizing")) return 60 + value * 39;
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

function createNameCropCanvas(image: HTMLImageElement): HTMLCanvasElement {
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  if (!sourceWidth || !sourceHeight) {
    throw new Error("That photo couldn't be read. Try another image or type the name above.");
  }

  const crop = getCardNameCrop(sourceWidth, sourceHeight);
  let scale = 1;
  if (crop.sw > 1500) scale = 1500 / crop.sw;
  else if (crop.sw < 900) scale = 900 / crop.sw;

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

  // Boost contrast on a grayscale crop so dark printed names read more reliably.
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

/** Runs local browser OCR on the card's top name strip and auto-detects a card name. */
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

  const cropCanvas = createNameCropCanvas(image);
  report(8, "Starting scanner...");

  const imported = (await import("tesseract.js")) as unknown as Partial<TesseractValues> & {
    default?: Partial<TesseractValues>;
  };
  const Tesseract = (imported.default ?? imported) as TesseractValues;

  let worker: Awaited<ReturnType<TesseractValues["createWorker"]>> | null = null;
  const stopWorker = () => {
    if (worker) void worker.terminate().catch(() => {});
  };
  signal?.addEventListener("abort", stopWorker, { once: true });

  try {
    worker = await Tesseract.createWorker("eng", Tesseract.OEM.LSTM_ONLY, {
      logger: (message: TesseractLog) => {
        const status = message.status ?? "scanning";
        report(weightedProgress(status, message.progress ?? 0), statusLabel(status));
      },
    });

    if (signal?.aborted) throw abortError();

    await worker.setParameters({
      tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
      user_defined_dpi: "300",
    });

    if (signal?.aborted) throw abortError();
    report(55, "Reading card name...");

    const { data } = await worker.recognize(cropCanvas);
    const rawText = data.text ?? "";
    const confidence = Math.round(Number.isFinite(data.confidence) ? data.confidence : 0);
    const name = extractCardName(rawText);
    const sure = isScanNameConfident(name, confidence);
    report(100, name ? "Card name found." : "Scan complete.");

    return { name, rawText, confidence, sure };
  } finally {
    signal?.removeEventListener("abort", stopWorker);
    if (worker) {
      await Promise.resolve(worker.terminate()).catch(() => {});
    }
  }
}
