import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { marked } from 'marked';
import { BENCHMARK_MARKDOWN } from '../fixtures/sample-content';

async function run() {
  console.log('Building HTML/CSS Paged-Media PDF benchmark...');
  const start = performance.now();

  const parsedHtml = await marked.parse(BENCHMARK_MARKDOWN);

  const htmlDocument = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <title>StudyPDF Benchmark Document</title>
  <style>
    @font-face {
      font-family: 'AnekBangla';
      src: url('../fonts/AnekBangla.ttf') format('truetype');
      font-weight: 100 900;
      font-style: normal;
    }

    @page {
      size: A4 portrait;
      margin: 18mm 16mm 20mm 16mm;
      @bottom-right {
        content: counter(page);
      }
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: 'AnekBangla', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 10pt;
      line-height: 1.6;
      color: #1a1a1a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }

    .document-header {
      font-size: 8pt;
      color: #64748b;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
    }

    h1 {
      font-size: 18pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 12px 0;
      border-bottom: 2px solid #cbd5e1;
      padding-bottom: 6px;
      page-break-after: avoid;
      break-after: avoid;
    }

    h2 {
      font-size: 13pt;
      font-weight: 700;
      color: #1e293b;
      margin: 18px 0 8px 0;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
      page-break-after: avoid;
      break-after: avoid;
    }

    h3 {
      font-size: 11pt;
      font-weight: 600;
      color: #334155;
      margin: 14px 0 6px 0;
      page-break-after: avoid;
      break-after: avoid;
    }

    h4 {
      font-size: 10pt;
      font-weight: 600;
      color: #475569;
      margin: 10px 0 4px 0;
      page-break-after: avoid;
      break-after: avoid;
    }

    p {
      margin: 0 0 8px 0;
      text-align: justify;
    }

    ul, ol {
      margin: 0 0 10px 0;
      padding-left: 20px;
    }

    li {
      margin-bottom: 4px;
    }

    blockquote {
      margin: 10px 0;
      padding: 8px 14px;
      background-color: #f8fafc;
      border-left: 4px solid #3b82f6;
      border-radius: 0 4px 4px 0;
      color: #334155;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
      font-size: 9pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 10px;
    }

    th {
      background-color: #f1f5f9;
      font-weight: 600;
      color: #0f172a;
      text-align: left;
    }

    tr:nth-child(even) td {
      background-color: #f8fafc;
    }

    pre {
      background-color: #0f172a;
      color: #f8fafc;
      padding: 10px 14px;
      border-radius: 6px;
      font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
      font-size: 8pt;
      line-height: 1.45;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-all;
      margin: 10px 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    code {
      font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
      font-size: 8.5pt;
      background-color: #f1f5f9;
      color: #b91c1c;
      padding: 2px 4px;
      border-radius: 3px;
    }

    pre code {
      background-color: transparent;
      color: inherit;
      padding: 0;
    }

    .math-snippet {
      background: #fdf4ff;
      border: 1px solid #d946ef;
      border-radius: 6px;
      padding: 8px;
      text-align: center;
      margin: 10px 0;
      font-family: 'Cambria Math', 'Times New Roman', serif;
      break-inside: avoid;
    }

    hr {
      border: 0;
      border-top: 1px solid #e2e8f0;
      margin: 16px 0;
    }

    @media print {
      body {
        background: transparent;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="document-header">
    <span>StudyPDF Benchmark Suite</span>
    <span>Mode: Faithful Document &amp; Study Notes</span>
  </div>

  ${parsedHtml}
</body>
</html>`;

  const htmlOutputPath = path.resolve('benchmark/output/benchmark-document.html');
  fs.writeFileSync(htmlOutputPath, htmlDocument, 'utf-8');
  console.log(`Saved HTML document to: ${htmlOutputPath}`);

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const pdfOutputPath = path.resolve('benchmark/output/html-css-sample.pdf');

  console.log('Invoking Chrome Headless Print-to-PDF...');
  execFileSync(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfOutputPath}`,
    `file://${htmlOutputPath.replace(/\\/g, '/')}`,
  ]);

  const duration = (performance.now() - start).toFixed(2);
  const stats = fs.statSync(pdfOutputPath);

  console.log(`Successfully generated HTML/CSS PDF: ${pdfOutputPath}`);
  console.log(`Render time: ${duration} ms`);
  console.log(`File size: ${(stats.size / 1024).toFixed(2)} KB`);
}

run().catch((err) => {
  console.error('Error running HTML/CSS benchmark runner:', err);
  process.exit(1);
});
