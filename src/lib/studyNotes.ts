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
  sections.push(`# 📖 ${structure.title} (Study Notes)`);

  // Heuristic Disclaimer Notice
  sections.push(
    `> **Heuristic Note:** These study notes were synthesized using client-side rule extraction (without external generative AI). Key takeaways, definitions, and checklists are highlighted for rapid exam revision. You can edit any part of this document before exporting. The full original source is preserved at the bottom.`
  );

  // Section 1: Executive Summary & Core Takeaways
  if (structure.takeaways.length > 0) {
    sections.push(`## 🎯 Core Takeaways & Key Concepts`);
    for (const takeaway of structure.takeaways) {
      sections.push(`- **Key Idea:** ${takeaway}`);
    }
  }

  // Section 2: Terminology & Definitions Glossary
  if (structure.definitions.length > 0) {
    sections.push(`## 📚 Key Definitions & Glossary`);
    for (const def of structure.definitions) {
      sections.push(`- **${def.term}**: ${def.definition}`);
    }
  }

  // Section 3: Critical Rules & Important Callouts
  if (structure.callouts.length > 0) {
    sections.push(`## 💡 Critical Rules & Exam Tips`);
    for (const callout of structure.callouts) {
      const emoji = callout.type === 'important' ? '🚨' : callout.type === 'warning' ? '⚠️' : '💡';
      sections.push(`> ${emoji} **${callout.title}:** ${callout.content}`);
    }
  }

  // Section 4: Quick Revision Checklist
  if (structure.checklist.length > 0) {
    sections.push(`## ✅ Exam Revision Checklist`);
    for (const item of structure.checklist) {
      sections.push(`- [ ] ${item}`);
    }
  } else if (structure.definitions.length > 0) {
    // Generate synthetic checklist from definitions if no explicit checklist existed
    sections.push(`## ✅ Exam Revision Checklist`);
    for (const def of structure.definitions.slice(0, 5)) {
      sections.push(`- [ ] Understand and be able to define **${def.term}**.`);
    }
  }

  // Section 5: Detailed Content, Comparisons & Code
  if (structure.bodyMarkdown) {
    sections.push(`## 📝 Detailed Study Content & Reference`);
    sections.push(structure.bodyMarkdown);
  }

  // Section 6: Full Original Source Preservation (Verbatim Archive)
  sections.push(`---`);
  sections.push(`## 🗄️ Original Source Reference (Verbatim Archive)`);
  sections.push(
    `*The complete source text is preserved below to ensure zero information is lost:*\n\n<details open>\n<summary><strong>View Original Copied Source</strong></summary>\n\n\`\`\`markdown\n${structure.originalSource.trim()}\n\`\`\`\n\n</details>`
  );

  return sections.join('\n\n');
}
