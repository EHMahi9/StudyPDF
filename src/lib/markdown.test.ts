import { describe, it, expect } from 'vitest';
import { parseMarkdownToHtml } from './markdown';

describe('markdown parser and sanitizer (with KaTeX math & security)', () => {
  it('returns empty string for empty or nullish input', () => {
    expect(parseMarkdownToHtml('')).toBe('');
    // @ts-expect-error testing invalid type handling
    expect(parseMarkdownToHtml(null)).toBe('');
  });

  it('correctly parses CommonMark headings, paragraphs, and emphasis', () => {
    const md = `# Heading 1
## Heading 2
This is a **bold** and *italic* paragraph with a [link](https://example.com).`;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('<h1>Heading 1</h1>');
    expect(html).toContain('<h2>Heading 2</h2>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">link</a>');
  });

  it('renders fenced code blocks with language classes and handles lines >150 chars', () => {
    const longLine = 'const veryLongConfigurationConstantWithExtensivePayloadParametersForSchedulingTasks = { id: 1, priority: 9999, description: "testing horizontal overflow protection in study notes" };';
    const md = `\`\`\`typescript
${longLine}
console.log(veryLongConfigurationConstantWithExtensivePayloadParametersForSchedulingTasks);
\`\`\``;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('<pre><code class="language-typescript">');
    expect(html).toContain(longLine);
  });

  it('renders GFM tables with table headers, rows, and cells', () => {
    const md = `| Algorithm | Time Complexity | Space Complexity |
| :--- | :---: | ---: |
| Quicksort | O(n log n) | O(log n) |
| Mergesort | O(n log n) | O(n) |`;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('<table>');
    expect(html).toContain('<thead>');
    expect(html).toContain('>Algorithm</th>');
    expect(html).toContain('>Quicksort</td>');
    expect(html).toContain('>O(n log n)</td>');
  });

  it('renders GFM task lists with checkboxes', () => {
    const md = `- [x] Completed task
- [ ] Pending task`;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('disabled');
    expect(html).toContain('checked');
    expect(html).toContain('Completed task');
    expect(html).toContain('Pending task');
  });

  it('renders blockquotes properly', () => {
    const md = `> This is an important study rule:
> Always verify edge cases.`;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('<blockquote>');
    expect(html).toContain('This is an important study rule:');
  });

  it('renders inline KaTeX math ($...$ and \\(...\\)) into HTML and MathML elements', () => {
    const md = `The mass-energy equivalence is $E = mc^2$ and Pythagorean theorem is \\(a^2 + b^2 = c^2\\).`;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('class="math-inline"');
    expect(html).toContain('class="katex"');
    expect(html).toContain('<math');
  });

  it('renders block KaTeX math ($$...$$ and \\[...\\]) into display math containers', () => {
    const md = `Here is Gaussian integral:

$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

And bracket format:
\\[
\\sum_{i=1}^n i = \\frac{n(n+1)}{2}
\\]`;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('class="math-block"');
    expect(html).toContain('class="katex-display"');
    expect(html).toContain('<math');
  });

  it('strictly preserves inline code containing dollar signs without converting to math', () => {
    const md = 'Run command `echo $HOME` and check `$not_math_variable$`.';

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('<code>echo $HOME</code>');
    expect(html).toContain('<code>$not_math_variable$</code>');
    expect(html).not.toContain('class="math-inline"');
  });

  it('strictly sanitizes and strips dangerous script tags and event handlers (XSS prevention)', () => {
    const dangerousMd = `# Malicious Title
<script>alert("hacked")</script>
<img src="invalid-image" onerror="alert('xss')" />
<a href="javascript:alert(1)">Click for free notes</a>
<div onclick="stealTokens()">Click here</div>`;

    const cleanHtml = parseMarkdownToHtml(dangerousMd);
    expect(cleanHtml).toContain('<h1>Malicious Title</h1>');
    expect(cleanHtml).not.toContain('<script>');
    expect(cleanHtml).not.toContain('alert("hacked")');
    expect(cleanHtml).not.toContain('onerror');
    expect(cleanHtml).not.toContain('javascript:alert(1)');
    expect(cleanHtml).not.toContain('onclick');
    expect(cleanHtml).not.toContain('stealTokens()');
  });

  it('neutralizes hostile payloads attempted inside math expressions', () => {
    const hostileMathMd = `Math with script injection: $\\text{<script>alert('xss')</script>}$ and <img src=x onerror=alert(1)>`;

    const cleanHtml = parseMarkdownToHtml(hostileMathMd);
    expect(cleanHtml).not.toContain('<script>');
    // Verify no HTML element has an onerror attribute
    expect(cleanHtml).not.toMatch(/<[a-z0-9]+\s+[^>]*onerror=/i);
    expect(cleanHtml).not.toContain('alert("xss")');
  });

  it('accurately parses and renders Bengali script and mixed Bengali-math expressions', () => {
    const md = `## বাংলা পাঠ প্রস্তুতি ও সমীকরণ
- **যুক্তবর্ণ**: বিজ্ঞান, পরীক্ষা, ক্ষমা, সত্ত্ব, অঙ্ক
- **সমীকরণ**: শক্তি সমীকরণ $E = mc^2$ এবং জটিলতা $O(\\log n)$
- **কার**: কি, কে, কৈ, কো, কৌ`;

    const html = parseMarkdownToHtml(md);
    expect(html).toContain('<h2>বাংলা পাঠ প্রস্তুতি ও সমীকরণ</h2>');
    expect(html).toContain('বিজ্ঞান, পরীক্ষা, ক্ষমা, সত্ত্ব, অঙ্ক');
    expect(html).toContain('শক্তি সমীকরণ');
    expect(html).toContain('class="math-inline"');
    expect(html).toContain('কি, কে, কৈ, কো, কৌ');
  });
});
