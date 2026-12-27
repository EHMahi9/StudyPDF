/**
 * StudyPDF — Markdown & KaTeX Mathematical Parsing & Sanitization Engine (Phase 2)
 *
 * Configures CommonMark & GitHub Flavored Markdown (GFM) parsing via `marked`,
 * seamlessly integrates client-side LaTeX math rendering via `katex` ($...$, $$...$$, \(...\), \[...\]),
 * and enforces strict XSS sanitization via `DOMPurify` (supporting HTML, MathML, and SVG).
 */

import { marked } from 'marked';
import katex from 'katex';
import DOMPurify from 'dompurify';

// Configure marked with custom KaTeX block and inline math extensions
marked.use({
  gfm: true,
  breaks: false, // Standard CommonMark line breaks
  extensions: [
    {
      name: 'blockMath',
      level: 'block',
      start(src: string): number | void {
        const idxDollar = src.indexOf('$$');
        const idxBracket = src.indexOf('\\[');
        if (idxDollar === -1) return idxBracket === -1 ? undefined : idxBracket;
        if (idxBracket === -1) return idxDollar;
        return Math.min(idxDollar, idxBracket);
      },
      tokenizer(src: string) {
        // Matches $$...$$
        const matchDollar = src.match(/^\$\$([\s\S]+?)\$\$/);
        if (matchDollar) {
          return {
            type: 'blockMath',
            raw: matchDollar[0],
            text: matchDollar[1].trim(),
          };
        }
        // Matches \[...\]
        const matchBracket = src.match(/^\\\[([\s\S]+?)\\\]/);
        if (matchBracket) {
          return {
            type: 'blockMath',
            raw: matchBracket[0],
            text: matchBracket[1].trim(),
          };
        }
      },
      renderer(token: import('marked').Tokens.Generic): string {
        const text = String(token.text ?? '');
        try {
          const rendered = katex.renderToString(text, {
            displayMode: true,
            throwOnError: false,
            strict: false,
            trust: false,
            maxExpand: 200,
            maxSize: 12,
          });
          return `<div class="math-block" aria-label="Display math formula">${rendered}</div>\n`;
        } catch {
          return `<div class="math-block math-error"><code>${escapeHtml(text)}</code></div>\n`;
        }
      },
    },
    {
      name: 'inlineMath',
      level: 'inline',
      start(src: string): number | void {
        const idxDollar = src.indexOf('$');
        const idxParen = src.indexOf('\\(');
        if (idxDollar === -1) return idxParen === -1 ? undefined : idxParen;
        if (idxParen === -1) return idxDollar;
        return Math.min(idxDollar, idxParen);
      },
      tokenizer(src: string) {
        // Skip block math starting with $$
        if (src.startsWith('$$')) return;

        // Matches $...$ (ensuring opening is not followed by space and closing is not preceded by space, and non-greedy within single math delimiters)
        const matchDollar = src.match(/^\$([^\s$](?:[^$]*?[^\s$])?)\$(?!\d)/);
        if (matchDollar) {
          return {
            type: 'inlineMath',
            raw: matchDollar[0],
            text: matchDollar[1].trim(),
          };
        }

        // Matches \(...\)
        const matchParen = src.match(/^\\\(([\s\S]+?)\\\)/);
        if (matchParen) {
          return {
            type: 'inlineMath',
            raw: matchParen[0],
            text: matchParen[1].trim(),
          };
        }
      },
      renderer(token: import('marked').Tokens.Generic): string {
        const text = String(token.text ?? '');
        try {
          const rendered = katex.renderToString(text, {
            displayMode: false,
            throwOnError: false,
            strict: false,
            trust: false,
            maxExpand: 200,
            maxSize: 12,
          });
          return `<span class="math-inline" aria-label="Inline math formula">${rendered}</span>`;
        } catch {
          return `<code class="math-inline math-error">${escapeHtml(text)}</code>`;
        }
      },
    },
  ],
});

// Robust DOMPurify instance resolution across browser & test environments
let cachedPurifyInstance: any = null;

function getPurify(): any {
  if (cachedPurifyInstance && typeof cachedPurifyInstance.sanitize === 'function') {
    return cachedPurifyInstance;
  }
  if (typeof DOMPurify === 'function' && typeof window !== 'undefined') {
    cachedPurifyInstance = DOMPurify(window);
  } else {
    cachedPurifyInstance = DOMPurify;
  }
  if (cachedPurifyInstance && typeof cachedPurifyInstance.addHook === 'function') {
    cachedPurifyInstance.addHook('afterSanitizeAttributes', (node: Element) => {
      if (node.tagName === 'A') {
        const href = node.getAttribute('href') || '';
        if (!href.startsWith('#')) {
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        }
      } else if (node.tagName === 'INPUT') {
        if ((node.getAttribute('type') || '').toLowerCase() !== 'checkbox') {
          node.remove();
          return;
        }
        node.setAttribute('disabled', '');
      }
    });
  }
  return cachedPurifyInstance;
}

/**
 * Parses markdown into secure, sanitized HTML markup ready for preview rendering.
 * Supports GFM tables, task lists, code blocks, Bengali text, and KaTeX math formulas.
 *
 * @param markdown The raw or normalized markdown input string
 * @returns Sanitized HTML string safe for innerHTML injection
 */
export function parseMarkdownToHtml(markdown: string): string {
  if (!markdown || typeof markdown !== 'string') {
    return '';
  }

  try {
    // 1. Compile Markdown & KaTeX to raw HTML via marked (synchronous)
    const rawHtml = marked.parse(markdown, { async: false }) as string;

    // 2. Strictly sanitize with DOMPurify with HTML, MathML, and SVG enabled for KaTeX
    const purify = getPurify();
    const cleanHtml = purify.sanitize(rawHtml, {
      USE_PROFILES: { html: true, mathMl: true, svg: true },
      ALLOWED_TAGS: [
        // Standard typography
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'p', 'br', 'hr',
        'ul', 'ol', 'li',
        'blockquote',
        'pre', 'code',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'a', 'strong', 'em', 'del', 's', 'b', 'i',
        'span', 'div',
        'input', // For GFM task list checkboxes: <input type="checkbox" disabled>
        'details', 'summary', // For expandable sections (e.g. original source preservation)
        // MathML & KaTeX tags
        'math', 'semantics', 'annotation',
        'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'msubsup',
        'mfrac', 'msqrt', 'mroot', 'mover', 'munder', 'munderover',
        'mspace', 'mtext', 'mtable', 'mtr', 'mtd', 'mpadded', 'mphantom',
        // SVG elements for radical roots and math accents
        'svg', 'path', 'line',
      ],
      ALLOWED_ATTR: [
        'href', 'title', 'target', 'rel',
        'class', 'id',
        'type', 'checked', 'disabled', // For task list checkboxes
        'align', // Table column alignment
        'style', // Safe CSS attributes required by KaTeX vertical alignment
        'aria-hidden', 'aria-label', 'role',
        // MathML attributes
        'xmlns', 'display', 'mathvariant', 'open', 'close',
        'stretchy', 'accent', 'lspace', 'rspace', 'columnalign',
        // SVG attributes
        'width', 'height', 'viewBox', 'd', 'fill', 'stroke',
      ],
      FORBID_TAGS: ['script', 'iframe', 'frame', 'object', 'embed', 'form'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
    });

    return cleanHtml;
  } catch (error) {
    console.error('Error during Markdown parsing/sanitization:', error);
    // Graceful fallback for unexpected parsing issues: escape HTML entities
    return escapeHtml(markdown);
  }
}

/**
 * Fallback escaping utility for malformed input edge cases
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
