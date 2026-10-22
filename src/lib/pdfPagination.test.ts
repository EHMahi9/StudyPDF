import { describe, expect, it } from 'vitest';
import {
  A4_HEIGHT_PT,
  A4_WIDTH_PT,
  DIRECT_PDF_MARGIN_PT,
  NEAR_BOUNDARY_TOLERANCE_PX,
  findSafeBreak,
  formatPageNumber,
  hasVisibleContentRow,
  isNearWhiteRow,
  planPages,
  roundPageBoundaries,
  type PagePlanInput,
} from './pdfPagination';

const BASE_INPUT: PagePlanInput = {
  canvasWidth: 1580,
  canvasHeight: 1000,
  pageWidthPt: A4_WIDTH_PT,
  pageHeightPt: A4_HEIGHT_PT,
  marginPt: DIRECT_PDF_MARGIN_PT,
};

const BAND_HEIGHT_PX = planPages(BASE_INPUT).bandHeightPx;

function planAtHeight(canvasHeight: number, safeBreak?: (idealOffset: number) => number) {
  return planPages({ ...BASE_INPUT, canvasHeight }, safeBreak);
}

describe('planPages', () => {
  it('keeps a short document on one page and formats its page number as Page 1 of 1', () => {
    const plan = planAtHeight(Math.floor(BAND_HEIGHT_PX * 0.5));

    expect(plan.pageCount).toBe(1);
    expect(plan.offsets).toEqual([0, Math.floor(BAND_HEIGHT_PX * 0.5)]);
    expect(formatPageNumber(1, plan.pageCount)).toBe('Page 1 of 1');
  });

  it('handles an exact page boundary without creating an empty trailing band', () => {
    const plan = planAtHeight(BAND_HEIGHT_PX);

    expect(plan.pageCount).toBe(1);
    expect(plan.offsets).toHaveLength(2);
    expect(plan.offsets[0]).toBe(0);
    expect(plan.offsets[1]).toBeCloseTo(BAND_HEIGHT_PX, 8);
  });

  it('creates two pages for content clearly beyond one band', () => {
    const canvasHeight = BAND_HEIGHT_PX + 5;
    const plan = planAtHeight(canvasHeight);

    expect(plan.pageCount).toBe(2);
    expect(plan.offsets).toHaveLength(3);
    expect(plan.offsets[1]).toBeCloseTo(BAND_HEIGHT_PX, 8);
    expect(plan.offsets[2]).toBeCloseTo(canvasHeight, 8);
  });

  it('creates three and five pages for longer documents', () => {
    expect(planAtHeight(BAND_HEIGHT_PX * 3).pageCount).toBe(3);
    expect(planAtHeight(BAND_HEIGHT_PX * 5).pageCount).toBe(5);
  });

  it('merges a 1-2 px final spill into the previous page but keeps a real spill', () => {
    expect(planAtHeight(BAND_HEIGHT_PX + 1).pageCount).toBe(1);
    expect(planAtHeight(BAND_HEIGHT_PX + NEAR_BOUNDARY_TOLERANCE_PX).pageCount).toBe(1);
    expect(planAtHeight(BAND_HEIGHT_PX + 5).pageCount).toBe(2);
  });

  it('produces strictly increasing, contiguous offsets ending at the content height', () => {
    const canvasHeight = BAND_HEIGHT_PX * 3 + 17;
    const plan = planAtHeight(canvasHeight);

    expect(plan.offsets[0]).toBe(0);
    expect(plan.offsets[plan.offsets.length - 1]).toBeCloseTo(canvasHeight, 8);

    for (let index = 1; index < plan.offsets.length; index += 1) {
      expect(plan.offsets[index]).toBeGreaterThan(plan.offsets[index - 1]);
    }

    const coveredHeight = plan.offsets
      .slice(1)
      .reduce((sum, offset, index) => sum + (offset - plan.offsets[index]), 0);
    expect(coveredHeight).toBeCloseTo(canvasHeight, 8);
  });

  it('uses an earlier whitespace break without omitting any rows', () => {
    const input: PagePlanInput = {
      canvasWidth: 100,
      canvasHeight: 250,
      pageWidthPt: 100,
      pageHeightPt: 100,
      marginPt: 0,
    };
    const safeBreak = (idealOffset: number) => Math.max(0, idealOffset - 10);
    const plan = planPages(input, safeBreak);

    expect(plan.pageCount).toBe(3);
    expect(plan.offsets).toEqual([0, 90, 180, 250]);
    expect(plan.offsets[plan.offsets.length - 1]).toBe(250);

    for (let index = 0; index < plan.pageCount; index += 1) {
      const bandHeight = plan.offsets[index + 1] - plan.offsets[index];
      expect(bandHeight).toBeLessThanOrEqual(plan.bandHeightPx);
    }
  });

  it('falls back to the ideal boundary when the heuristic finds nothing', () => {
    const input: PagePlanInput = {
      canvasWidth: 100,
      canvasHeight: 250,
      pageWidthPt: 100,
      pageHeightPt: 100,
      marginPt: 0,
    };
    const plan = planPages(input, (idealOffset) => idealOffset);

    expect(plan.offsets).toEqual([0, 100, 200, 250]);
    expect(plan.pageCount).toBe(3);
  });

  it('returns a safe one-page plan for degenerate input', () => {
    const plan = planPages({
      canvasWidth: 0,
      canvasHeight: 0,
      pageWidthPt: 0,
      pageHeightPt: 0,
      marginPt: Number.NaN,
    });

    expect(plan.pageCount).toBe(1);
    expect(plan.offsets).toHaveLength(2);
    expect(plan.offsets[0]).toBe(0);
    expect(Number.isFinite(plan.ptPerPx)).toBe(true);
    expect(plan.ptPerPx).toBeGreaterThan(0);
  });
});

describe('roundPageBoundaries', () => {
  it('rounds every valid plan to positive, contiguous, complete page bands', () => {
    const heights = [
      1,
      1.4,
      2,
      2.4,
      BAND_HEIGHT_PX - 1,
      BAND_HEIGHT_PX,
      BAND_HEIGHT_PX + 1,
      BAND_HEIGHT_PX + 2,
      BAND_HEIGHT_PX + 2.4,
      BAND_HEIGHT_PX + 3,
      BAND_HEIGHT_PX * 2 + 17,
      BAND_HEIGHT_PX * 5 + 17,
    ];

    for (const height of heights) {
      const plan = planAtHeight(height);
      const boundaries = roundPageBoundaries(plan.offsets, height);
      const expectedHeight = Math.max(1, Math.round(height));

      expect(boundaries).toHaveLength(plan.pageCount + 1);
      expect(boundaries[0]).toBe(0);
      expect(boundaries[boundaries.length - 1]).toBe(expectedHeight);

      for (let index = 1; index < boundaries.length; index += 1) {
        expect(boundaries[index]).toBeGreaterThan(boundaries[index - 1]);
      }

      const coveredRows = boundaries
        .slice(1)
        .reduce((sum, boundary, index) => sum + (boundary - boundaries[index]), 0);
      expect(coveredRows).toBe(expectedHeight);
    }
  });

  it('keeps the 1-2 px final spill as one valid band and splits once beyond it', () => {
    const mergedHeight = BAND_HEIGHT_PX + 2;
    const mergedPlan = planAtHeight(mergedHeight);
    expect(mergedPlan.pageCount).toBe(1);
    expect(roundPageBoundaries(mergedPlan.offsets, mergedHeight)).toEqual([
      0,
      Math.round(mergedHeight),
    ]);

    const splitHeight = BAND_HEIGHT_PX + 3;
    const splitPlan = planAtHeight(splitHeight);
    expect(splitPlan.pageCount).toBe(2);
    expect(roundPageBoundaries(splitPlan.offsets, splitHeight)).toHaveLength(3);
  });

  it('rejects plans that would collapse after rounding', () => {
    expect(() => roundPageBoundaries([0, 1.2, 1.4], 1.4)).toThrow(
      'Could not compute a valid PDF page boundary.'
    );
  });

  it('rejects malformed plans before PDF generation', () => {
    expect(() => roundPageBoundaries([0], 10)).toThrow('Page plan is invalid.');
    expect(() => roundPageBoundaries([0, Number.NaN], 10)).toThrow('Page plan is invalid.');
  });
});

describe('findSafeBreak', () => {
  it('returns the nearest safe row at or before the ideal boundary', () => {
    const safeRows = new Set([200, 190, 180, 120]);
    expect(findSafeBreak(200, 48, (offset) => safeRows.has(offset))).toBe(200);
    expect(findSafeBreak(200, 48, (offset) => safeRows.has(offset) && offset < 200)).toBe(190);
  });

  it('does not search below the requested minimum offset', () => {
    const safeRows = new Set([100, 180]);
    expect(findSafeBreak(200, 48, (offset) => safeRows.has(offset), 170)).toBe(180);
  });

  it('falls back to the ideal offset when no row is safe', () => {
    expect(findSafeBreak(200.5, 48, () => false, 0)).toBe(200.5);
  });
});

describe('canvas row classification', () => {
  const whiteRow = new Uint8ClampedArray(16).fill(255);
  const darkRow = new Uint8ClampedArray(16).fill(0);
  for (let index = 3; index < darkRow.length; index += 4) {
    darkRow[index] = 255;
  }
  const mostlyWhiteRow = new Uint8ClampedArray(800).fill(255);
  mostlyWhiteRow[0] = 0;
  mostlyWhiteRow[1] = 0;
  mostlyWhiteRow[2] = 0;

  it('recognises near-white rows and visible content rows', () => {
    expect(isNearWhiteRow(whiteRow)).toBe(true);
    expect(hasVisibleContentRow(whiteRow)).toBe(false);
    expect(isNearWhiteRow(darkRow)).toBe(false);
    expect(hasVisibleContentRow(darkRow)).toBe(true);
    expect(isNearWhiteRow(mostlyWhiteRow)).toBe(true);
    expect(hasVisibleContentRow(mostlyWhiteRow)).toBe(true);
  });

  it('treats transparent pixels as paper', () => {
    const transparentRow = new Uint8ClampedArray(16);
    expect(isNearWhiteRow(transparentRow)).toBe(true);
    expect(hasVisibleContentRow(transparentRow)).toBe(false);
  });
});

describe('formatPageNumber', () => {
  it('formats single-page documents as Page 1 of 1', () => {
    expect(formatPageNumber(1, 1)).toBe('Page 1 of 1');
  });

  it('omits numbering for invalid or non-positive total/index', () => {
    expect(formatPageNumber(1, 0)).toBeNull();
    expect(formatPageNumber(0, 1)).toBeNull();
    expect(formatPageNumber(-1, 1)).toBeNull();
    expect(formatPageNumber(1, -1)).toBeNull();
    expect(formatPageNumber(1, Number.NaN)).toBeNull();
    expect(formatPageNumber(Number.NaN, 1)).toBeNull();
  });

  it('formats every multipage label with Western digits', () => {
    expect(formatPageNumber(1, 2)).toBe('Page 1 of 2');
    expect(formatPageNumber(2, 2)).toBe('Page 2 of 2');
    expect(formatPageNumber(3, 3)).toBe('Page 3 of 3');
    expect(formatPageNumber(10, 10)).toBe('Page 10 of 10');
    expect(formatPageNumber(1, 2)).toMatch(/^Page \d+ of \d+$/);
  });

  it('uses the same final plan for the actual page count and every stamp', () => {
    const plan = planAtHeight(BAND_HEIGHT_PX * 3 + 17);
    const labels = Array.from({ length: plan.pageCount }, (_, index) =>
      formatPageNumber(index + 1, plan.pageCount)
    );

    expect(plan.pageCount).toBe(4);
    expect(labels).toHaveLength(plan.pageCount);
    expect(labels).toEqual(['Page 1 of 4', 'Page 2 of 4', 'Page 3 of 4', 'Page 4 of 4']);
  });
});
