/**
 * StudyPDF — Deterministic Rule-Based Study Notes Transformation Engine (Phase 2)
 *
 * Provides transparent, client-side, rule-based extraction of:
 * 1. Document Title & Topic Identification
 * 2. Core Takeaways & Executive Summary
 * 3. Key Definitions & Terminology Glossary
 * 4. Callout Cards (Important notes, tips, warnings)
 * 5. Exam Revision Checklist & Action Items
 * 6. Structured Body (Tables, Code Blocks, Subsections)
 * 7. Complete Original Source Preservation (Verbatim Archive)
 *
 * CONSTRAINTS:
 * - 100% Deterministic: No generative or external AI APIs.
 * - Zero Silent Deletions: Complete original source text is always preserved and accessible.
 * - Editable & Auditable: Emits clean Markdown designed for student review before export.
 */

export interface StudyNotesStructure {
  title: string;
  takeaways: string[];
  definitions: Array<{ term: string; definition: string }>;
  callouts: Array<{ type: 'important' | 'tip' | 'warning' | 'note'; title: string; content: string }>;
  checklist: string[];
  tables: string[];
  codeBlocks: string[];
  bodyMarkdown: string;
  originalSource: string;
  stats: {
    takeawaysCount: number;
    definitionsCount: number;
    calloutsCount: number;
    checklistCount: number;
  };
}

/**
 * Parses source markdown and applies deterministic extraction rules to produce a structured study notes object.
 */
export function extractStudyNotes(source: string): StudyNotesStructure {
  if (!source || !source.trim()) {
    return {
      title: 'Study Notes & Exam Revision',
      takeaways: [],
      definitions: [],
      callouts: [],
      checklist: [],
      tables: [],
      codeBlocks: [],
      bodyMarkdown: '',
      originalSource: '',
      stats: { takeawaysCount: 0, definitionsCount: 0, calloutsCount: 0, checklistCount: 0 },
    };
  }

  const lines = source.split(/\r?\n/);
  let title = '';
  const takeaways: string[] = [];
  const definitions: Array<{ term: string; definition: string }> = [];
  const callouts: Array<{ type: 'important' | 'tip' | 'warning' | 'note'; title: string; content: string }> = [];
  const checklist: string[] = [];
  const tables: string[] = [];
  const codeBlocks: string[] = [];
  const remainingLines: string[] = [];

  // 1. Extract Title: First # Heading or first non-empty line
  for (const line of lines) {
    const headingMatch = line.match(/^#\s+(.+)$/);
    if (headingMatch && !title) {
      title = headingMatch[1].trim();
      break;
    }
  }
  if (!title) {
    const firstLine = lines.find((l) => l.trim().length > 0);
    title = firstLine ? firstLine.replace(/^#+\s*/, '').trim() : 'Study Notes & Exam Revision';
  }

  // 2. Scan lines for definitions, callouts, checklist items, and takeaways
  let inCodeBlock = false;
  let currentCodeBuffer: string[] = [];
  let inTable = false;
  let currentTableBuffer: string[] = [];
  let currentBlockquoteBuffer: string[] = [];

  const flushBlockquote = () => {
    if (currentBlockquoteBuffer.length === 0) return;
    const fullQuote = currentBlockquoteBuffer.join(' ').trim();
    currentBlockquoteBuffer = [];

    // Classify callout type
    let type: 'important' | 'tip' | 'warning' | 'note' = 'note';
    let calloutTitle = 'Note';
    let content = fullQuote;

    const labelMatch = fullQuote.match(/^(\*\*([^*]+?)\*\*|\b(Important|Warning|Caution|Tip|Note)\b:?)\s*(.+)/i);
    if (labelMatch) {
      const rawLabel = (labelMatch[2] || labelMatch[3] || '').toLowerCase();
      content = labelMatch[4].trim();

      if (rawLabel.includes('important') || rawLabel.includes('গুরুত্বপূর্ণ')) {
        type = 'important';
        calloutTitle = 'Important Rule';
      } else if (rawLabel.includes('warning') || rawLabel.includes('caution') || rawLabel.includes('সতর্কতা')) {
        type = 'warning';
        calloutTitle = 'Warning / Pitfall';
      } else if (rawLabel.includes('tip') || rawLabel.includes('পরামর্শ')) {
        type = 'tip';
        calloutTitle = 'Study Tip';
      } else {
        calloutTitle = labelMatch[2] || 'Key Note';
      }
    }

    callouts.push({ type, title: calloutTitle, content });
  };

  const flushTable = () => {
    if (currentTableBuffer.length === 0) return;
    tables.push(currentTableBuffer.join('\n'));
    currentTableBuffer = [];
  };

  const flushCode = () => {
    if (currentCodeBuffer.length === 0) return;
    codeBlocks.push(currentCodeBuffer.join('\n'));
    currentCodeBuffer = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Track Code Blocks
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        currentCodeBuffer.push(line);
        flushCode();
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
        currentCodeBuffer.push(line);
      }
      continue;
    }

    if (inCodeBlock) {
      currentCodeBuffer.push(line);
      continue;
    }

    // Track Tables
    if (line.trim().startsWith('|')) {
      inTable = true;
      currentTableBuffer.push(line);
      continue;
    } else if (inTable) {
      flushTable();
      inTable = false;
    }

    // Track Blockquotes
    if (line.trim().startsWith('>')) {
      const stripped = line.replace(/^>\s*/, '').trim();
      // If the current line starts a new callout keyword, flush any previous blockquote
      const isNewCallout = /^(?:\*\*([^*]+?)\*\*|\b(?:Important|Warning|Caution|Tip|Note)\b)/i.test(stripped);
      if (isNewCallout && currentBlockquoteBuffer.length > 0) {
        flushBlockquote();
      }
      currentBlockquoteBuffer.push(stripped);
      continue;
    } else if (currentBlockquoteBuffer.length > 0) {
      flushBlockquote();
    }

    // Check for GFM task list items: - [ ] or - [x]
    const taskMatch = line.match(/^[-*]\s*\[([ xX])\]\s*(.+)$/);
    if (taskMatch) {
      checklist.push(taskMatch[2].trim());
      continue;
    }

    // Check for Key Definitions: **Term**: Definition or - **Term**: Definition
    const defMatch = line.match(/^[-*]?\s*\*\*([^*]+?)\*\*[\s:—–-]+([^\n]+)$/);
    if (defMatch && defMatch[1].length < 60) {
      definitions.push({
        term: defMatch[1].trim(),
        definition: defMatch[2].trim(),
      });
      continue;
    }

    // Check for Takeaway / Summary cues
    const takeawayMatch = line.match(/^(?:[-*]\s*)?(?:\*\*(?:Takeaway|Key Takeaway|Summary|Key Concept)\*\*:\s*)(.+)/i);
    if (takeawayMatch) {
      takeaways.push(takeawayMatch[1].trim());
      continue;
    }

    remainingLines.push(line);
  }

  // Final flushes
  if (currentBlockquoteBuffer.length > 0) flushBlockquote();
  if (inTable) flushTable();
  if (inCodeBlock) flushCode();

  // If no explicit takeaways were found, extract up to 3 bolded assertions or first descriptive paragraph
  if (takeaways.length === 0) {
    for (const line of remainingLines) {
      const boldMatch = line.match(/\*\*([^*]{10,120})\*\*/);
      if (boldMatch && !takeaways.includes(boldMatch[1].trim())) {
        takeaways.push(boldMatch[1].trim());
        if (takeaways.length >= 3) break;
      }
    }
  }

  // If still empty, use the first substantive non-heading paragraph
  if (takeaways.length === 0) {
    for (const line of remainingLines) {
      const trimmed = line.trim();
      if (trimmed.length > 30 && !trimmed.startsWith('#') && !trimmed.startsWith('|') && !trimmed.startsWith('```')) {
        takeaways.push(trimmed);
        break;
      }
    }
  }

  // Build clean body markdown from remaining structured lines
  const bodyMarkdown = remainingLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    title,
    takeaways,
    definitions,
    callouts,
    checklist,
    tables,
    codeBlocks,
    bodyMarkdown,
    originalSource: source,
    stats: {
      takeawaysCount: takeaways.length,
      definitionsCount: definitions.length,
      calloutsCount: callouts.length,
      checklistCount: checklist.length,
    },
  };
}

/**
 * Transforms raw/normalized source into a formatted, high-density Study Notes markdown document.
 * Includes executive summary cards, glossary, callout boxes, exam checklists, and preserved source archive.
 */
export function transformToStudyNotesMarkdown(source: string): string {
  const structure = extractStudyNotes(source);

  const sections: string[] = [];

  // Header Title
  sections.push(`# ${structure.title} (Study Notes)`);

  // Heuristic Disclaimer Notice
  sections.push(
    `> **Heuristic Note:** These study notes were synthesized using client-side rule extraction (without external generative AI). Key takeaways, definitions, and checklists are highlighted for rapid exam revision. You can edit any part of this document before exporting. The full original source is preserved at the bottom.`
  );

  // Section 1: Executive Summary & Core Takeaways
  if (structure.takeaways.length > 0) {
    sections.push(`## Core Takeaways & Key Concepts`);
    for (const takeaway of structure.takeaways) {
      sections.push(`- **Key Idea:** ${takeaway}`);
    }
  }

  // Section 2: Terminology & Definitions Glossary
  if (structure.definitions.length > 0) {
    sections.push(`## Key Definitions & Glossary`);
    for (const def of structure.definitions) {
      sections.push(`- **${def.term}**: ${def.definition}`);
    }
  }

  // Section 3: Critical Rules & Important Callouts
  if (structure.callouts.length > 0) {
    sections.push(`## Critical Rules & Exam Tips`);
    for (const callout of structure.callouts) {
      sections.push(`> **${callout.title}:** ${callout.content}`);
    }
  }

  // Section 4: Quick Revision Checklist
  if (structure.checklist.length > 0) {
    sections.push(`## Exam Revision Checklist`);
    for (const item of structure.checklist) {
      sections.push(`- [ ] ${item}`);
    }
  } else if (structure.definitions.length > 0) {
    // Generate synthetic checklist from definitions if no explicit checklist existed
    sections.push(`## Exam Revision Checklist`);
    for (const def of structure.definitions.slice(0, 5)) {
      sections.push(`- [ ] Understand and be able to define **${def.term}**.`);
    }
  }

  // Section 5: Detailed Content, Comparisons & Code
  if (structure.bodyMarkdown) {
    sections.push(`## Detailed Study Content & Reference`);
    sections.push(structure.bodyMarkdown);
  }

  // Section 6: Full Original Source Preservation (Verbatim Archive)
  sections.push(`---`);
  sections.push(`## Original Source Reference (Verbatim Archive)`);
  sections.push(
    `*The complete source text is preserved below to ensure zero information is lost:*\n\n<details open>\n<summary><strong>View Original Copied Source</strong></summary>\n\n\`\`\`markdown\n${structure.originalSource.trim()}\n\`\`\`\n\n</details>`
  );

  return sections.join('\n\n');
}

/**
 * Strips conversational AI intros, outros, headers, and copy artifacts
 * while strictly preserving all student notes, headings, code, tables, math, and Bengali script.
 * Emits clean, normalized verbatim document text.
 */
export function transformToCleanDocumentMarkdown(source: string): string {
  if (!source || !source.trim()) return '';

  let processed = source;

  // 1. Line endings and non-breaking spaces
  processed = processed.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  processed = processed.replace(/\u00A0/g, ' ');

  // 2. Strip Standalone Model Headers
  const modelHeaderRegex = /^(?:ChatGPT|Claude|DeepSeek|Gemini)(?:\s+(?:said|responded))?:?\s*\n+/gim;
  processed = processed.replace(modelHeaderRegex, '');

  // 3. Strip Conversational AI Intros at start of text
  const conversationalIntroRegex = /^(?:[#*>\s-]*)?(?:(?:Sure!?|Certainly!?|Of course!?|Here(?:'s| is)|Below is|I'd be happy to help|Happy to help|Here are the notes|Here is your study guide|Here is a summary)[!,.]?(?:\s+[^\n]+)?)\n+/i;
  while (conversationalIntroRegex.test(processed.trimStart())) {
    processed = processed.trimStart().replace(conversationalIntroRegex, '');
  }

  // 4. Strip Copy Button Artifacts
  const explicitCopyArtifactRegex = /^[ \t]*(?:Copy code|Copy to clipboard)[ \t]*\n?/gim;
  processed = processed.replace(explicitCopyArtifactRegex, '');
  const solitaryCopyBeforeCodeRegex = /^[ \t]*Copy[ \t]*\n(?=[ \t]*```)/gim;
  processed = processed.replace(solitaryCopyBeforeCodeRegex, '');

  // 5. Strip Conversational AI Outros at end of text
  const conversationalOutroRegex = /\n+(?:[#*>\s-]*)?(?:(?:Hope this helps!?|Hope that helps!?|Hope that clarifies!?|Let me know if you (?:have any questions|need anything else|would like me to expand)[^\n]*|Feel free to ask[^\n]*|Good luck with your (?:studies|exam|preparation)!?)[^\n]*)\s*$/i;
  while (conversationalOutroRegex.test(processed.trimEnd())) {
    processed = processed.trimEnd().replace(conversationalOutroRegex, '');
  }

  // 6. Clean consecutive excessive blank lines
  processed = processed.replace(/\n{3,}/g, '\n\n').trim();

  return processed;
}

/**
 * Extracts math formulas, KaTeX blocks, and algorithmic recurrence/complexity equations from markdown.
 */
export function extractFormulas(source: string): string[] {
  if (!source || !source.trim()) return [];

  const formulas: string[] = [];
  const seen = new Set<string>();

  const addFormula = (formula: string) => {
    const cleaned = formula.trim();
    if (cleaned && cleaned.length >= 3 && !seen.has(cleaned)) {
      seen.add(cleaned);
      formulas.push(cleaned);
    }
  };

  // 1. Match display math blocks: $$ ... $$
  const blockMathRegex = /\$\$([\s\S]*?)\$\$/g;
  let match: RegExpExecArray | null;
  while ((match = blockMathRegex.exec(source)) !== null) {
    addFormula(`$$${match[1].trim()}$$`);
  }

  // 2. Match inline math: $ ... $ (excluding escaped \$)
  const inlineMathRegex = /(?<!\\)\$([^$\n]+?)(?<!\\)\$/g;
  while ((match = inlineMathRegex.exec(source)) !== null) {
    const content = match[1].trim();
    if (/[=+\-*/^_\\()0-9]/.test(content)) {
      addFormula(`$${content}$`);
    }
  }

  // 3. Scan lines for explicit mathematical relations or asymptotic notations (e.g., T(n) =, O(log n))
  const lines = source.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || trimmed.startsWith('```')) continue;

    const recurrenceMatch = trimmed.match(/\bT\([a-zA-Z0-9\s/+-]+\)\s*=\s*[^.,;\n]+/);
    if (recurrenceMatch) {
      addFormula(recurrenceMatch[0].trim());
    }

    const eqMatch = trimmed.match(/\b([a-zA-Z]+(?:\s+[a-zA-Z]+)?)\s*=\s*([a-zA-Z0-9_+\-*/()//\s^]+)/);
    if (eqMatch && !trimmed.startsWith('let ') && !trimmed.startsWith('const ') && !trimmed.startsWith('var ')) {
      const rhs = eqMatch[2].trim();
      if (/[+\-*/^]/.test(rhs) && rhs.length < 50 && !rhs.includes(';') && !rhs.includes('{')) {
        addFormula(`${eqMatch[1].trim()} = ${rhs}`);
      }
    }
  }

  return formulas;
}

/**
 * Transforms raw/normalized source into a high-yield Exam Revision markdown document.
 * Front-loads interactive checklists, quick formula sheet, and Q&A flashcards for rapid revision.
 * Full original source is preserved at the bottom.
 */
export function transformToExamRevisionMarkdown(source: string): string {
  const structure = extractStudyNotes(source);
  const formulas = extractFormulas(source);

  const sections: string[] = [];

  // Title
  sections.push(`# ${structure.title} (Exam Revision Sheet)`);

  // Heuristic Disclaimer Notice
  sections.push(
    `> **⚡ Exam Revision Sheet:** High-yield reference front-loading critical exam checklists, rapid formula sheets, and self-testing flashcards. Synthesized with client-side deterministic extraction. The complete original source is preserved below.`
  );

  // Section 1: Front-loaded High-Yield Exam Checklist
  sections.push(`## ⚡ High-Yield Exam Checklist`);
  if (structure.checklist.length > 0) {
    for (const item of structure.checklist) {
      sections.push(`- [ ] ${item}`);
    }
  }
  // Synthesize checklist items from key definitions
  if (structure.definitions.length > 0) {
    for (const def of structure.definitions) {
      sections.push(`- [ ] Master definition & application: **${def.term}**`);
    }
  }
  if (structure.checklist.length === 0 && structure.definitions.length === 0) {
    sections.push(`- [ ] Review core concepts and solve sample problems.`);
  }

  // Section 2: Quick Formula & Math Sheet (if formulas exist)
  if (formulas.length > 0) {
    sections.push(`## 📐 Quick Formula & Math Sheet`);
    for (const formula of formulas) {
      if (formula.startsWith('$$')) {
        sections.push(formula);
      } else {
        sections.push(`- **Formula / Complexity:** ${formula}`);
      }
    }
  }

  // Section 3: Q&A Flashcard-Style Glossary (Self-Testing)
  if (structure.definitions.length > 0) {
    sections.push(`## 🗂️ Flashcard Glossary (Self-Testing)`);
    for (const def of structure.definitions) {
      sections.push(`> **Q: What is ${def.term}?**\n> **A:** ${def.definition}`);
    }
  }

  // Section 4: Critical Rules & Pitfalls (Callouts)
  if (structure.callouts.length > 0) {
    sections.push(`## ⚠️ Critical Rules & Pitfalls`);
    for (const callout of structure.callouts) {
      sections.push(`> **${callout.title}:** ${callout.content}`);
    }
  }

  // Section 5: Core Takeaways & Executive Summary
  if (structure.takeaways.length > 0) {
    sections.push(`## 🎯 Core Takeaways & Golden Rules`);
    for (const takeaway of structure.takeaways) {
      sections.push(`- **Key Point:** ${takeaway}`);
    }
  }

  // Section 6: Detailed Reference & Code
  if (structure.bodyMarkdown) {
    sections.push(`## 📖 Detailed Reference & Implementation`);
    sections.push(structure.bodyMarkdown);
  }

  // Section 7: Full Original Source Preservation (Verbatim Archive)
  sections.push(`---`);
  sections.push(`## Original Source Reference (Verbatim Archive)`);
  sections.push(
    `*The complete source text is preserved below to ensure zero information is lost:*\n\n<details open>\n<summary><strong>View Original Copied Source</strong></summary>\n\n\`\`\`markdown\n${structure.originalSource.trim()}\n\`\`\`\n\n</details>`
  );

  return sections.join('\n\n');
}
