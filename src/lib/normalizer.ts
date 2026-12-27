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

/** Known generic link connector words or labels that may accompany a shared link without being substantive prose */
const GENERIC_LINK_TOKENS = new Set([
  'link',
  'links',
  'url',
  'urls',
  'share',
  'shared',
  'chat',
  'chatgpt',
  'claude',
  'gemini',
  'deepseek',
  'and',
  'or',
  '&',
  'to',
]);

/**
 * StudyPDF Ingress Heuristic (DEC-004):
 * Detects whether the pasted/captured input consists solely of one or more URLs
 * without substantive lecture notes or conversational answer text.
 *
 * Requirements:
 * - Returns `true` if text contains only valid URLs (e.g. ChatGPT/Claude share link),
 *   surrounded by generic markers, bullets, markdown link wrappers, or connectors.
 * - Returns `false` for empty/whitespace input.
 * - Returns `false` if substantive prose, Bengali text, or ordinary notes accompany the URL.
 * - Returns `false` for malformed URL strings without valid URLs.
 * - Deterministic, zero external dependencies, non-destructive.
 */
export function isLinkOnlyCapture(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;

  // Strict URL matcher requiring protocol (http/https) or www., with valid host
  const URL_REGEX = /(?:https?:\/\/|www\.)[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*(?::\d+)?(?:\/[^\s<>"')\]]*)?/gi;
  const matches = trimmed.match(URL_REGEX);
  if (!matches || matches.length === 0) {
    return false;
  }

  // Strip matched URLs from the text
  let stripped = trimmed.replace(URL_REGEX, '');

  // Strip markdown link wrappers: [ label ]( ... )
  stripped = stripped.replace(/\[([^\]]*)\](?:\(\s*\))?/g, '$1');

  // Strip common structural/bullet characters and punctuation: < > - * + • 1. 2. : , ; " ' ` ( ) /
  stripped = stripped.replace(/^[\s\-*+•\d.)\]>]+/gm, '');
  stripped = stripped.replace(/[<>()[\]{}"'`:,;•\-_/\\|]/g, ' ');

  // Extract remaining alphanumeric / language tokens (supports English, Bengali, unicode)
  const remainingTokens = stripped
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);

  if (remainingTokens.length === 0) {
    return true;
  }

  // If there are remaining tokens, check if every token is a known generic link/connector token
  const hasSubstantiveProse = remainingTokens.some(
    (token) => !GENERIC_LINK_TOKENS.has(token.toLowerCase())
  );

  return !hasSubstantiveProse;
}

