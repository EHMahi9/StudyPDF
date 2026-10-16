import { describe, it, expect } from 'vitest';
import { normalizeCopiedText } from './normalizer';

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
