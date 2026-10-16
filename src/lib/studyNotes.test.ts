import { describe, it, expect } from 'vitest';
import { extractStudyNotes, transformToStudyNotesMarkdown } from './studyNotes';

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
    expect(markdown).toContain('## ✅ Exam Revision Checklist');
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
