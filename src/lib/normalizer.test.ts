import { describe, it, expect } from 'vitest';
import { normalizeCopiedText, isLinkOnlyCapture } from './normalizer';

describe('normalizer', () => {
  it('handles empty and nullish input gracefully', () => {
    const result = normalizeCopiedText('');
    expect(result.text).toBe('');
    expect(result.stats.characterCount).toBe(0);
    expect(result.stats.wordCount).toBe(0);
    expect(result.stats.lineCount).toBe(0);
  });

  it('normalizes CRLF and CR to LF line endings', () => {
    const raw = 'Line 1\r\nLine 2\rLine 3\nLine 4';
    const result = normalizeCopiedText(raw);
    expect(result.text).toBe('Line 1\nLine 2\nLine 3\nLine 4');
  });

  it('normalizes non-breaking spaces to standard spaces', () => {
    const raw = 'Hello\u00A0World\u00A0StudyPDF';
    const result = normalizeCopiedText(raw);
    expect(result.text).toBe('Hello World StudyPDF');
  });

  it('strips standalone "ChatGPT said:" header without affecting normal sentences', () => {
    const raw = `ChatGPT said:
Here is your study guide on sorting algorithms.`;
    const result = normalizeCopiedText(raw);
    expect(result.text.trim()).toBe('Here is your study guide on sorting algorithms.');
    expect(result.stats.modelHeadersRemoved).toBe(1);

    // Sentence inside paragraph should NOT be stripped
    const sentence = 'In class today, ChatGPT said: this was important.';
    const resultSentence = normalizeCopiedText(sentence);
    expect(resultSentence.text).toBe(sentence);
    expect(resultSentence.stats.modelHeadersRemoved).toBe(0);
  });

  it('strips standalone "Copy code" and "Copy to clipboard" button artifacts above code blocks', () => {
    const raw = `Here is the Python implementation:

Copy code
\`\`\`python
def quicksort(arr):
    return arr
\`\`\`

And the command:

Copy to clipboard
\`\`\`bash
python script.py
\`\`\``;

    const result = normalizeCopiedText(raw);
    expect(result.text).toContain('Here is the Python implementation:');
    expect(result.text).toContain('```python\ndef quicksort(arr):\n    return arr\n```');
    expect(result.text).toContain('```bash\npython script.py\n```');
    expect(result.text).not.toContain('Copy code');
    expect(result.text).not.toContain('Copy to clipboard');
    expect(result.stats.copyButtonsRemoved).toBe(2);
  });

  it('strips solitary "Copy" label ONLY when immediately preceding a code fence', () => {
    const raw = `Code sample:

Copy
\`\`\`javascript
console.log("test");
\`\`\``;

    const result = normalizeCopiedText(raw);
    expect(result.text).toContain('```javascript\nconsole.log("test");\n```');
    expect(result.text).not.toContain('\nCopy\n');
    expect(result.stats.copyButtonsRemoved).toBe(1);
  });

  it('PRESERVES legitimate student content where "Copy" is part of notes or followed by regular text (Regression Test)', () => {
    const legitimateStudentNote = `Please perform the following steps carefully:
Copy
the assignment files to your local repository directory.

## Topic: Copy
Constructors in C++:
- Shallow Copy: Copies pointer addresses.
- Deep Copy: Duplicates the underlying dynamically allocated memory.`;

    const result = normalizeCopiedText(legitimateStudentNote);
    // Must NOT strip "Copy" before "the assignment files"
    expect(result.text).toContain('Copy\nthe assignment files');
    expect(result.text).toContain('## Topic: Copy');
    expect(result.text).toContain('Shallow Copy');
    expect(result.text).toContain('Deep Copy');
    expect(result.stats.copyButtonsRemoved).toBe(0);
  });

  it('preserves code blocks and indentation completely untouched', () => {
    const rawCode = `\`\`\`javascript
function calculateSum(a, b) {
    // Indented with 4 spaces
    if (a > 0) {
        return a + b;
    }
    return 0;
}
\`\`\``;
    const result = normalizeCopiedText(rawCode);
    expect(result.text).toBe(rawCode);
  });

  it('preserves Bengali text and complex conjuncts', () => {
    const bengaliText = `### কম্পিউটার বিজ্ঞানের মূল বিষয়সমূহ

১. **অ্যালগরিদম**: সমস্যার ধারাবাহিক সমাধান (যুক্তবর্ণ: ক্ষ, জ্ঞ, ত্ত)।
২. **ডেটা স্ট্রাকচার**: তথ্য সংরক্ষণের কাঠামো।`;

    const result = normalizeCopiedText(bengaliText);
    expect(result.text).toBe(bengaliText);
    expect(result.stats.characterCount).toBe(bengaliText.length);
  });
});

describe('isLinkOnlyCapture (DEC-004 Ingress Heuristic)', () => {
  it('returns true for a single standalone URL (e.g., ChatGPT share link)', () => {
    expect(isLinkOnlyCapture('https://chatgpt.com/share/67bc7d54-1234-5678')).toBe(true);
    expect(isLinkOnlyCapture('http://example.com/notes')).toBe(true);
    expect(isLinkOnlyCapture('www.ebnulhasanmahi.me')).toBe(true);
  });

  it('returns true for URLs with leading/trailing whitespace and newlines', () => {
    expect(isLinkOnlyCapture('   \n  https://claude.ai/chat/abc-123 \n\t  ')).toBe(true);
  });

  it('returns true for multiple URLs separated by newlines, bullets, or connectors', () => {
    const multiple = `https://chatgpt.com/share/67bc7d54
https://claude.ai/share/890123`;
    expect(isLinkOnlyCapture(multiple)).toBe(true);

    const bullets = `- https://example.com/one
* https://example.com/two
1. https://example.com/three`;
    expect(isLinkOnlyCapture(bullets)).toBe(true);

    const withConnector = `https://chatgpt.com/share/1 and https://chatgpt.com/share/2`;
    expect(isLinkOnlyCapture(withConnector)).toBe(true);
  });

  it('returns true for markdown links and angle bracket links without substantive prose', () => {
    expect(isLinkOnlyCapture('[ChatGPT Share Link](https://chatgpt.com/share/12345)')).toBe(true);
    expect(isLinkOnlyCapture('[link](https://example.com)')).toBe(true);
    expect(isLinkOnlyCapture('<https://chatgpt.com/share/abcdef>')).toBe(true);
    expect(isLinkOnlyCapture('[https://site.org](https://site.org)')).toBe(true);
  });

  it('returns false for empty, nullish, or whitespace-only input', () => {
    expect(isLinkOnlyCapture('')).toBe(false);
    expect(isLinkOnlyCapture('   \n\t  ')).toBe(false);
    // @ts-expect-error test invalid types
    expect(isLinkOnlyCapture(null)).toBe(false);
    // @ts-expect-error test invalid types
    expect(isLinkOnlyCapture(undefined)).toBe(false);
  });

  it('returns false for ordinary text containing a URL (false positive prevention)', () => {
    expect(isLinkOnlyCapture('Here is the study guide on quicksort: https://chatgpt.com/share/123')).toBe(false);
    expect(isLinkOnlyCapture('Please review https://example.com before tomorrow class.')).toBe(false);
    expect(isLinkOnlyCapture('- Source reference: https://en.wikipedia.org/wiki/Binary_search for further reading')).toBe(false);
  });

  it('returns false for Bengali text containing a URL', () => {
    expect(isLinkOnlyCapture('এখানে বাইনারি সার্চের ব্যাখ্যা আছে: https://chatgpt.com/share/123')).toBe(false);
    expect(isLinkOnlyCapture('বিস্তারিত জানতে দেখুন https://example.com/bengali-notes')).toBe(false);
  });

  it('returns false for ordinary text without any URLs', () => {
    expect(isLinkOnlyCapture('Just some regular study notes about computer science and algorithms.')).toBe(false);
    expect(isLinkOnlyCapture('# Algorithms: Quicksort\nQuicksort is an efficient divide-and-conquer algorithm.')).toBe(false);
  });

  it('returns false for malformed URL-like strings without actual valid URLs', () => {
    expect(isLinkOnlyCapture('http://')).toBe(false);
    expect(isLinkOnlyCapture('https://')).toBe(false);
    expect(isLinkOnlyCapture('www.')).toBe(false);
    expect(isLinkOnlyCapture('htttps://not a real url')).toBe(false);
  });
});
