import { describe, it, expect } from 'vitest';
import {
  extractStudyNotes,
  transformToStudyNotesMarkdown,
  transformToCleanDocumentMarkdown,
  extractFormulas,
  transformToExamRevisionMarkdown,
} from './studyNotes';

describe('Study Notes Transformation Engine (Deterministic & Lossless)', () => {
  const sampleInput = `# Algorithms: Binary Search

Binary Search is a divide-and-conquer algorithm that finds the position of a target value within a sorted array.

## 1. Complexity & Performance

| Algorithm | Average Time | Worst Time | Space |
| :--- | :---: | :---: | ---: |
| Binary Search | O(log n) | O(log n) | O(1) |

## 2. Key Definitions

- **Divide and Conquer**: An algorithm design paradigm that recursively breaks down a problem into subproblems.
- **Search Space**: The range of indices within which the target element must lie.
- **Midpoint**: The pivot index calculated via left + (right - left) // 2.

## 3. Important Notes & Pitfalls

> **Important Rule:** The input collection must be sorted prior to executing binary search.
> **Warning:** Integer overflow can occur in C++ or Java if (left + right) / 2 exceeds INT_MAX.
> **Tip:** Use binary search on the answer space for optimization problems.

## 4. Exam Preparation Checklist

- [x] Master iterative implementation
- [ ] Practice recursive implementation
- [ ] Memorize recurrence relation T(n) = T(n/2) + O(1)

## 5. Bengali Summary (বাংলা সারসংক্ষেপ)
বাইনারি সার্চ অ্যালগরিদমে যুক্তবর্ণের সঠিক ব্যবহার নিশ্চিত করা হয়েছে।
- **সংজ্ঞা**: সাজানো তালিকায় দ্রুততম অনুসন্ধান পদ্ধতি।
- **যুক্তাক্ষর**: বিজ্ঞান, পরীক্ষা, উত্তর, ব্রাহ্মণ।
`;

  it('is completely deterministic: identical source yields identical notes', () => {
    const run1 = transformToStudyNotesMarkdown(sampleInput);
    const run2 = transformToStudyNotesMarkdown(sampleInput);
    expect(run1).toEqual(run2);
  });

  it('extracts document title correctly', () => {
    const notes = extractStudyNotes(sampleInput);
    expect(notes.title).toBe('Algorithms: Binary Search');
  });

  it('extracts key definitions into structured glossary items', () => {
    const notes = extractStudyNotes(sampleInput);
    expect(notes.definitions.length).toBeGreaterThanOrEqual(3);
    const termNames = notes.definitions.map((d) => d.term);
    expect(termNames).toContain('Divide and Conquer');
    expect(termNames).toContain('Search Space');
    expect(termNames).toContain('Midpoint');
  });

  it('extracts and classifies callouts (important, warning, tip)', () => {
    const notes = extractStudyNotes(sampleInput);
    expect(notes.callouts.length).toBe(3);

    const types = notes.callouts.map((c) => c.type);
    expect(types).toContain('important');
    expect(types).toContain('warning');
    expect(types).toContain('tip');

    const importantCallout = notes.callouts.find((c) => c.type === 'important');
    expect(importantCallout?.content).toContain('The input collection must be sorted');
  });

  it('extracts checklist items for exam revision', () => {
    const notes = extractStudyNotes(sampleInput);
    expect(notes.checklist).toContain('Master iterative implementation');
    expect(notes.checklist).toContain('Practice recursive implementation');
  });

  it('synthesizes checklist items from definitions if no explicit checklist is provided', () => {
    const inputWithoutChecklist = `# Data Structures
- **Stack**: LIFO collection.
- **Queue**: FIFO collection.`;

    const markdown = transformToStudyNotesMarkdown(inputWithoutChecklist);
    expect(markdown).toContain('## Exam Revision Checklist');
    expect(markdown).toContain('Understand and be able to define **Stack**');
    expect(markdown).toContain('Understand and be able to define **Queue**');
  });

  it('preserves the complete original source in an accessible verbatim archive (zero silent loss)', () => {
    const markdown = transformToStudyNotesMarkdown(sampleInput);
    expect(markdown).toContain('Original Source Reference (Verbatim Archive)');
    expect(markdown).toContain('<details open>');
    expect(markdown).toContain('Binary Search is a divide-and-conquer algorithm');
    expect(markdown).toContain('T(n) = T(n/2) + O(1)');
    expect(markdown).toContain('বিজ্ঞান, পরীক্ষা, উত্তর, ব্রাহ্মণ');
  });

  it('includes clear heuristic notice disclosing rule-based extraction boundaries', () => {
    const markdown = transformToStudyNotesMarkdown(sampleInput);
    expect(markdown).toContain('Heuristic Note:');
    expect(markdown).toContain('client-side rule extraction');
    expect(markdown).toContain('without external generative AI');
  });

  it('handles empty, whitespace, and minimal input gracefully without crashing', () => {
    expect(() => extractStudyNotes('')).not.toThrow();
    expect(() => transformToStudyNotesMarkdown('')).not.toThrow();
    const emptyNotes = extractStudyNotes('   ');
    expect(emptyNotes.takeaways).toEqual([]);
    expect(emptyNotes.definitions).toEqual([]);
  });

  it('preserves tables, code blocks, and Bengali script intact in body content', () => {
    const notes = extractStudyNotes(sampleInput);
    expect(notes.tables.length).toBe(1);
    expect(notes.tables[0]).toContain('| Binary Search | O(log n) |');
    expect(notes.bodyMarkdown).toContain('বাইনারি সার্চ অ্যালগরিদমে যুক্তবর্ণের সঠিক ব্যবহার');

    const transformed = transformToStudyNotesMarkdown(sampleInput);
    expect(transformed).toContain('বিজ্ঞান, পরীক্ষা, উত্তর, ব্রাহ্মণ');
  });
});

describe('Clean Document Transformation (Preset: clean-doc)', () => {
  it('strips conversational AI intros, model headers, outros, and copy button artifacts', () => {
    const rawAiOutput = `ChatGPT said:
Sure! Here is a complete guide on Sorting Algorithms for your upcoming exam.

# Sorting Algorithms

Sorting arranges elements in a specified order.

Copy code
\`\`\`python
def bubble_sort(arr):
    return arr
\`\`\`

Here is a math formula: $O(n^2)$.

Hope this helps! Let me know if you have any questions or need further clarification.`;

    const cleaned = transformToCleanDocumentMarkdown(rawAiOutput);

    // Assert conversational filler is stripped
    expect(cleaned).not.toContain('ChatGPT said:');
    expect(cleaned).not.toContain('Sure! Here is a complete guide');
    expect(cleaned).not.toContain('Copy code');
    expect(cleaned).not.toContain('Hope this helps!');
    expect(cleaned).not.toContain('Let me know if you have any questions');

    // Assert student notes, headings, code, and math are preserved
    expect(cleaned).toContain('# Sorting Algorithms');
    expect(cleaned).toContain('Sorting arranges elements in a specified order.');
    expect(cleaned).toContain('```python\ndef bubble_sort(arr):\n    return arr\n```');
    expect(cleaned).toContain('$O(n^2)$');
  });

  it('preserves Bengali text, complex conjuncts, and tables in clean document', () => {
    const bengaliInput = `Certainly! Below is the Bengali notes:

# কম্পিউটার বিজ্ঞান

| বিষয় | গুরুত্ব |
| --- | --- |
| অ্যালগরিদম | সর্বোচ্চ |

যুক্তবর্ণসমূহ: বিজ্ঞান, পরীক্ষা, ক্ষেত্র।

Good luck with your studies!`;

    const cleaned = transformToCleanDocumentMarkdown(bengaliInput);
    expect(cleaned).not.toContain('Certainly! Below is the Bengali notes:');
    expect(cleaned).not.toContain('Good luck with your studies!');
    expect(cleaned).toContain('# কম্পিউটার বিজ্ঞান');
    expect(cleaned).toContain('| বিষয় | গুরুত্ব |');
    expect(cleaned).toContain('বিজ্ঞান, পরীক্ষা, ক্ষেত্র');
  });

  it('handles empty and whitespace input without error', () => {
    expect(transformToCleanDocumentMarkdown('')).toBe('');
    expect(transformToCleanDocumentMarkdown('   \n\t ')).toBe('');
  });
});

describe('Formula Extraction Engine (extractFormulas)', () => {
  it('extracts display math blocks, inline KaTeX, and recurrence equations', () => {
    const textWithMath = `# Algorithms Math
Block formula:
$$E = mc^2$$

Complexity: $O(\\log n)$ and $O(1)$.
Recurrence relation:
T(n) = T(n/2) + O(1)

And equation:
midpoint = left + (right - left) // 2
`;
    const formulas = extractFormulas(textWithMath);
    expect(formulas).toContain('$$E = mc^2$$');
    expect(formulas).toContain('$O(\\log n)$');
    expect(formulas).toContain('$O(1)$');
    expect(formulas).toContain('T(n) = T(n/2) + O(1)');
    expect(formulas).toContain('midpoint = left + (right - left) // 2');
  });

  it('returns empty array when no formulas exist', () => {
    expect(extractFormulas('Just a regular paragraph with no math formulas.')).toEqual([]);
    expect(extractFormulas('')).toEqual([]);
  });
});

describe('Exam Revision Transformation (Preset: exam-revision)', () => {
  const revisionInput = `# Algorithms: Binary Search

Binary Search is a divide-and-conquer algorithm.

## Complexity
Time complexity: $O(\\log n)$
Recurrence: T(n) = T(n/2) + O(1)

## Key Terms
- **Binary Search**: Fast search on sorted arrays.
- **Midpoint**: Target pivot index.

> **Important Rule:** Array must be sorted.
> **Warning:** Integer overflow can occur.

- [x] Review base cases
- [ ] Implement recursive variant

### বাংলা অংশ
বাংলা যুক্তবর্ণ: প্রস্তুতি, পরীক্ষা।
`;

  it('front-loads high-yield exam checklist with explicit and synthesized items', () => {
    const result = transformToExamRevisionMarkdown(revisionInput);
    expect(result).toContain('# Algorithms: Binary Search (Exam Revision Sheet)');
    expect(result).toContain('## ⚡ High-Yield Exam Checklist');

    // Explicit checklist items
    expect(result).toContain('- [ ] Implement recursive variant');

    // Synthesized items from key terms
    expect(result).toContain('- [ ] Master definition & application: **Binary Search**');
    expect(result).toContain('- [ ] Master definition & application: **Midpoint**');
  });

  it('includes quick formula and math sheet', () => {
    const result = transformToExamRevisionMarkdown(revisionInput);
    expect(result).toContain('## 📐 Quick Formula & Math Sheet');
    expect(result).toContain('$O(\\log n)$');
    expect(result).toContain('T(n) = T(n/2) + O(1)');
  });

  it('formats key definitions as self-testing Q&A flashcards', () => {
    const result = transformToExamRevisionMarkdown(revisionInput);
    expect(result).toContain('## 🗂️ Flashcard Glossary (Self-Testing)');
    expect(result).toContain('> **Q: What is Binary Search?**\n> **A:** Fast search on sorted arrays.');
    expect(result).toContain('> **Q: What is Midpoint?**\n> **A:** Target pivot index.');
  });

  it('includes critical rules, pitfalls, and preserves complete original source', () => {
    const result = transformToExamRevisionMarkdown(revisionInput);
    expect(result).toContain('## ⚠️ Critical Rules & Pitfalls');
    expect(result).toContain('Array must be sorted.');
    expect(result).toContain('Original Source Reference (Verbatim Archive)');
    expect(result).toContain('<details open>');
    expect(result).toContain('বাংলা যুক্তবর্ণ: প্রস্তুতি, পরীক্ষা।');
  });

  it('handles empty input gracefully', () => {
    expect(() => transformToExamRevisionMarkdown('')).not.toThrow();
    const result = transformToExamRevisionMarkdown('');
    expect(result).toContain('Exam Revision Sheet');
  });
});
