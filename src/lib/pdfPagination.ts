/**
 * Pure geometry and formatting helpers for the Direct Image PDF pagination.
 *
 * This module deliberately has no DOM, jsPDF, or html2canvas dependency so the
 * page count and footer labels can be unit-tested without a browser canvas.
 */

export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;
export const DIRECT_PDF_MARGIN_PT = 24;

/** Backward search window used by the approved whitespace-aware break heuristic. */
export const SAFE_BREAK_WINDOW_PX = 48;

/** A final band this small is merged into the previous page to avoid a sliver page. */
export const NEAR_BOUNDARY_TOLERANCE_PX = 2;

/** Per-channel minimum considered "near white" when scanning canvas rows. */
export const NEAR_WHITE_CHANNEL = 244;

/** Maximum share of sampled pixels that may be non-white for a row to be a safe break. */
export const MAX_NON_WHITE_RATIO = 0.015;

export interface PagePlanInput {
  canvasWidth: number;
  canvasHeight: number;
  pageWidthPt: number;
  pageHeightPt: number;
  marginPt: number;
}

export interface PagePlan {
  /** PDF points per captured canvas pixel (based on the printable width). */
  ptPerPx: number;
  /** Printable band height in canvas pixels. */
  bandHeightPx: number;
  /** N + 1 contiguous offsets; offsets[0] is 0 and offsets[N] is the content height. */
  offsets: number[];
  /** Actual number of pages the plan will generate. */
  pageCount: number;
}

function positiveOr(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function rowStats(
  rgba: ArrayLike<number>,
  channelThreshold: number,
  sampleStridePx: number
): { sampled: number; nonWhite: number } {
  const stride = Math.max(1, Math.floor(sampleStridePx)) * 4;
  let sampled = 0;
  let nonWhite = 0;

  for (let index = 0; index + 3 < rgba.length; index += stride) {
    sampled += 1;

    // Fully transparent pixels are paper, not content.
    if (rgba[index + 3] < 8) continue;

    if (
      rgba[index] < channelThreshold ||
      rgba[index + 1] < channelThreshold ||
      rgba[index + 2] < channelThreshold
    ) {
      nonWhite += 1;
    }
  }

  return { sampled, nonWhite };
}

/**
 * A row is safe for a page break when at least 98.5% of its sampled pixels are
 * near white. This tolerates a few anti-aliased specks without splitting a line.
 */
export function isNearWhiteRow(
  rgba: ArrayLike<number>,
  channelThreshold = NEAR_WHITE_CHANNEL,
  sampleStridePx = 2
): boolean {
  const { sampled, nonWhite } = rowStats(rgba, channelThreshold, sampleStridePx);
  if (sampled === 0) return true;
  return nonWhite / sampled <= MAX_NON_WHITE_RATIO;
}

/** Used to trim trailing paper while preserving any visible content row. */
export function hasVisibleContentRow(
  rgba: ArrayLike<number>,
  channelThreshold = NEAR_WHITE_CHANNEL,
  sampleStridePx = 2
): boolean {
  return rowStats(rgba, channelThreshold, sampleStridePx).nonWhite > 0;
}

/**
 * Search backwards from the ideal boundary for a safe whitespace row.
 * Returns the ideal offset unchanged when no safe row exists.
 */
export function findSafeBreak(
  idealOffset: number,
  windowPx: number,
  isSafeRow: (offset: number) => boolean,
  minOffset = 0
): number {
  if (!Number.isFinite(idealOffset)) return idealOffset;

  const ideal = Math.floor(idealOffset);
  const window = Number.isFinite(windowPx) ? Math.max(0, Math.floor(windowPx)) : 0;
  const lowerBound = Math.max(Math.floor(minOffset) + 1, ideal - window);

  try {
    for (let offset = ideal; offset >= lowerBound; offset -= 1) {
      if (isSafeRow(offset)) return offset;
    }
  } catch {
    // A canvas read failure must never prevent pagination; fall back safely.
  }

  return idealOffset;
}

/**
 * Build the final page plan. The same offsets and pageCount are used to crop the
 * images, add jsPDF pages, and stamp "Page X of Y", so the labels cannot drift
 * from the actual final page count.
 */
export function planPages(
  input: PagePlanInput,
  safeBreak?: (idealOffset: number) => number
): PagePlan {
  const canvasWidth = positiveOr(input.canvasWidth, 1);
  const canvasHeight = positiveOr(input.canvasHeight, 1);
  const pageWidthPt = positiveOr(input.pageWidthPt, A4_WIDTH_PT);
  const pageHeightPt = positiveOr(input.pageHeightPt, A4_HEIGHT_PT);
  const marginPt =
    Number.isFinite(input.marginPt) && input.marginPt >= 0 ? input.marginPt : 0;

  const contentWidthPt = Math.max(1, pageWidthPt - marginPt * 2);
  const contentHeightPt = Math.max(1, pageHeightPt - marginPt * 2);
  const ptPerPx = contentWidthPt / canvasWidth;
  const bandHeightPx = Math.max(1, contentHeightPt / ptPerPx);

  const offsets: number[] = [0];
  let current = 0;

  // Every iteration advances by at least one pixel, so this always terminates.
  while (current < canvasHeight) {
    let next = Math.min(canvasHeight, current + bandHeightPx);

    if (next < canvasHeight && safeBreak) {
      const proposed = safeBreak(next);
      if (Number.isFinite(proposed)) {
        // Keep the heuristic backward-only and always make forward progress.
        next = Math.min(next, Math.max(current + 1, proposed));
      }
    }

    if (!(next > current)) {
      next = Math.min(canvasHeight, current + 1);
    }

    offsets.push(next);
    current = next;
  }

  // Merge a sliver final band into the previous page. The merged band can extend
  // at most NEAR_BOUNDARY_TOLERANCE_PX into the bottom margin and never reaches
  // the vector footer.
  if (offsets.length >= 3) {
    const finalBand = offsets[offsets.length - 1] - offsets[offsets.length - 2];
    if (finalBand <= NEAR_BOUNDARY_TOLERANCE_PX) {
      offsets.splice(offsets.length - 2, 1);
    }
  }

  return {
    ptPerPx,
    bandHeightPx,
    offsets,
    pageCount: Math.max(1, offsets.length - 1),
  };
}

/**
 * Convert the floating-point page plan to integer canvas rows before creating
 * any PDF pages. Every returned band has at least one row, every source row is
 * covered exactly once, and an invalid/collapsed plan fails before a partial PDF
 * is produced.
 */
export function roundPageBoundaries(offsets: number[], contentHeight: number): number[] {
  if (
    offsets.length < 2 ||
    offsets.some((offset) => !Number.isFinite(offset)) ||
    !Number.isFinite(contentHeight)
  ) {
    throw new Error('Page plan is invalid.');
  }

  const height = Math.max(1, Math.round(contentHeight));
  const boundaries = offsets.map((offset) =>
    Math.max(0, Math.min(height, Math.round(offset)))
  );

  boundaries[0] = 0;
  boundaries[boundaries.length - 1] = height;

  for (let index = 1; index < boundaries.length; index += 1) {
    if (boundaries[index] <= boundaries[index - 1]) {
      throw new Error('Could not compute a valid PDF page boundary.');
    }
  }

  return boundaries;
}

/**
 * Formats standard page numbering. Single-page documents display "Page 1 of 1".
 * Western/Latin digits are used by default (no localization).
 */
export function formatPageNumber(index: number, total: number): string | null {
  if (!Number.isFinite(total) || total < 1 || !Number.isFinite(index) || index < 1) return null;
  return `Page ${index} of ${total}`;
}
