/**
 * StudyPDF — Normalization Engine (Phase 1)
 *
 * Implements conservative, deterministic normalization for copied conversational AI text
 * (ChatGPT, Claude, DeepSeek, Gemini).
 *
 * Boundary rule:
 * Must NOT rewrite, invent, or drop user text, equations, or code.
 * Only strips known web-copy artifacts and normalizes whitespace/newlines.
 */

export interface NormalizationOptions {
  /** Strip isolated "Copy code" buttons and labels from raw clipboard copy */
  stripCopyArtifacts?: boolean;
  /** Strip isolated model attribution headers (e.g., "ChatGPT said:") */
  stripModelHeaders?: boolean;
  /** Normalize line endings (\r\n -> \n) and non-breaking spaces */
  normalizeWhitespace?: boolean;
}

export interface NormalizationResult {
  /** The normalized markdown string */
  text: string;
  /** Stats on what was normalized */
  stats: {
    lineCount: number;
    wordCount: number;
    characterCount: number;
    copyButtonsRemoved: number;
    modelHeadersRemoved: number;
  };
}

const DEFAULT_OPTIONS: Required<NormalizationOptions> = {
  stripCopyArtifacts: true,
  stripModelHeaders: true,
  normalizeWhitespace: true,
};

/**
 * Normalizes copied ChatGPT / AI response text conservatively.
 */
export function normalizeCopiedText(
  rawText: string,
  options: NormalizationOptions = {}
): NormalizationResult {
  if (!rawText) {
    return {
      text: '',
      stats: {
        lineCount: 0,
        wordCount: 0,
        characterCount: 0,
        copyButtonsRemoved: 0,
        modelHeadersRemoved: 0,
      },
    };
  }

  const opts = { ...DEFAULT_OPTIONS, ...options };
  let processed = rawText;
  let copyButtonsRemoved = 0;
  let modelHeadersRemoved = 0;

  // 1. Whitespace & Line Ending Normalization
  if (opts.normalizeWhitespace) {
    // Convert CRLF and CR to LF
    processed = processed.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    // Replace non-breaking spaces with standard space
    processed = processed.replace(/\u00A0/g, ' ');
  }

  // 2. Strip Standalone Model Headers (e.g., "ChatGPT said:", "Claude said:")
  if (opts.stripModelHeaders) {
    // Only match at start of text or after empty lines to avoid stripping text inside paragraphs
    const modelHeaderRegex = /^(?:ChatGPT|Claude|DeepSeek|Gemini)(?:\s+(?:said|responded))?:?\s*\n+/gim;
    const matches = processed.match(modelHeaderRegex);
    if (matches) {
      modelHeadersRemoved = matches.length;
      processed = processed.replace(modelHeaderRegex, '');
    }
  }

  // 3. Strip Standalone Copy Button Labels Conservatively
  if (opts.stripCopyArtifacts) {
    // 3a. Explicit multi-word UI copy button artifacts on their own line (e.g. "Copy code", "Copy to clipboard")
    const explicitCopyArtifactRegex = /^[ \t]*(?:Copy code|Copy to clipboard)[ \t]*\n?/gim;
    const explicitMatches = processed.match(explicitCopyArtifactRegex);
    if (explicitMatches) {
      copyButtonsRemoved += explicitMatches.length;
      processed = processed.replace(explicitCopyArtifactRegex, '');
    }

    // 3b. Solitary "Copy" label ONLY when immediately preceding a code block fence (```)
    // Strictly protects legitimate student text like "Copy\nthe above files" or "Copy\nconstructors"
    const solitaryCopyBeforeCodeRegex = /^[ \t]*Copy[ \t]*\n(?=[ \t]*```)/gim;
    const solitaryMatches = processed.match(solitaryCopyBeforeCodeRegex);
    if (solitaryMatches) {
      copyButtonsRemoved += solitaryMatches.length;
      processed = processed.replace(solitaryCopyBeforeCodeRegex, '');
    }
  }

  // 4. Clean consecutive excessive blank lines (more than 2 blank lines -> 2 blank lines)
  processed = processed.replace(/\n{4,}/g, '\n\n\n');

  // Compute word and character statistics
  const trimmed = processed.trim();
  const lineCount = trimmed ? trimmed.split('\n').length : 0;
  const wordCount = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const characterCount = processed.length;

  return {
    text: processed,
    stats: {
      lineCount,
      wordCount,
      characterCount,
      copyButtonsRemoved,
      modelHeadersRemoved,
    },
  };
}
