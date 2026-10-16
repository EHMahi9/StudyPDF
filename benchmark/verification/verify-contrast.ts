import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { VERIFICATION_MARKDOWN } from './test-content';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getLuminance(r: number, g: number, b: number): number {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function parseRgb(colorStr: string): [number, number, number] {
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return [0, 0, 0];
  return [parseInt(match[1], 10), parseInt(match[2], 10), parseInt(match[3], 10)];
}

function getContrastRatio(fgRgb: [number, number, number], bgRgb: [number, number, number]): number {
  const l1 = getLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);
  const l2 = getLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

async function waitHttpOk(url: string, timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timeout waiting for HTTP OK: ${url}`);
}

async function runContrastVerification() {
  console.log('=== StudyPDF Live Browser Contrast & Visibility Verification ===\n');

  const port = 4173;
  const cdpPort = 9225;
  const appUrl = `http://127.0.0.1:${port}`;
  const profileDir = path.join(__dirname, '.temp-contrast-profile');

  // 1. Spawn Vite Preview
  console.log('[Step 1] Spawning Vite preview on http://127.0.0.1:4173...');
  const viteBin = process.platform === 'win32'
    ? path.resolve('node_modules/.bin/vite.cmd')
    : path.resolve('node_modules/.bin/vite');

  const viteProcess = spawn(viteBin, ['preview', '--port', String(port), '--host', '127.0.0.1', '--strictPort'], {
    shell: true,
    stdio: 'pipe',
  });

  let chromeProcess: any = null;
  let ws: any = null;

  try {
    await waitHttpOk(appUrl);
    console.log('Vite preview is ready.\n');

    // 2. Launch Chrome Headless
    const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    console.log('[Step 2] Launching Chrome Headless with isolated profile...');
    chromeProcess = spawn(
      chromePath,
      [
        '--headless=new',
        `--remote-debugging-port=${cdpPort}`,
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${profileDir}`,
        '--disable-gpu',
        '--window-size=1440,900',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    await waitHttpOk(`http://127.0.0.1:${cdpPort}/json/version`);
    console.log('Chrome CDP debugging port is active.\n');

    // 3. Connect CDP via Node 24 native WebSocket
    const listRes = await fetch(`http://127.0.0.1:${cdpPort}/json`);
    const targets = (await listRes.json()) as any[];
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const wsUrl = pageTarget.webSocketDebuggerUrl;

    ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 1;
    const sendCommand = (method: string, params: any = {}): Promise<any> => {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        const handler = (evt: any) => {
          const data = JSON.parse(evt.data);
          if (data.id === id) {
            ws.removeEventListener('message', handler);
            if (data.error) reject(new Error(JSON.stringify(data.error)));
            else resolve(data.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    };

    await sendCommand('Page.enable');
    await sendCommand('Runtime.enable');
    await sendCommand('DOM.enable');

    // Force OS dark mode preference emulation!
    console.log('[Step 3] Emulating prefers-color-scheme: dark...');
    await sendCommand('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-color-scheme', value: 'dark' }],
    });

    // 4. Navigate to App
    console.log(`[Step 4] Navigating to ${appUrl}...`);
    await sendCommand('Page.navigate', { url: appUrl });
    await new Promise((r) => setTimeout(r, 1200));

    // 5. Inject Test Markdown Content into Editor
    console.log('[Step 5] Injecting test content (Bengali, Math, Tables, Code)...');
    const escapedMarkdown = JSON.stringify(VERIFICATION_MARKDOWN);
    const inputResult = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const textarea = document.getElementById('markdown-editor');
        if (!textarea) return { error: 'Textarea not found' };
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeSetter.call(textarea, ${escapedMarkdown});
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        return { success: true, length: textarea.value.length };
      })()`,
      returnByValue: true,
    });
    console.log('Input injection result:', inputResult.result?.value);
    await new Promise((r) => setTimeout(r, 1000));

    // 6. Inspect Computed Styles in Faithful PDF Mode
    console.log('[Step 6] Auditing Computed Styles & Contrast under Faithful PDF Mode in Dark Interface...');
    const faithfulInspection = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const getStyle = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = window.getComputedStyle(el);
          return {
            color: cs.color,
            backgroundColor: cs.backgroundColor,
            borderBottomColor: cs.borderBottomColor,
            borderLeftColor: cs.borderLeftColor,
            fontWeight: cs.fontWeight
          };
        };

        return {
          appInterface: {
            body: getStyle('body'),
            header: getStyle('.app-header'),
            brandTitle: getStyle('.brand-title'),
            editor: getStyle('.markdown-textarea'),
            previewHeader: getStyle('.preview-header')
          },
          documentSheet: {
            sheet: getStyle('.document-sheet'),
            h1: getStyle('.document-sheet .markdown-content h1'),
            h2: getStyle('.document-sheet .markdown-content h2'),
            h3: getStyle('.document-sheet .markdown-content h3'),
            p: getStyle('.document-sheet .markdown-content p'),
            strong: getStyle('.document-sheet .markdown-content strong'),
            link: getStyle('.document-sheet .markdown-content a'),
            blockquote: getStyle('.document-sheet .markdown-content blockquote'),
            blockquoteP: getStyle('.document-sheet .markdown-content blockquote p'),
            th: getStyle('.document-sheet .markdown-content th'),
            td: getStyle('.document-sheet .markdown-content td'),
            evenTd: getStyle('.document-sheet .markdown-content tr:nth-child(even) td'),
            inlineCode: getStyle('.document-sheet .markdown-content :not(pre) > code'),
            pre: getStyle('.document-sheet .markdown-content pre'),
            preCode: getStyle('.document-sheet .markdown-content pre code'),
            katex: getStyle('.document-sheet .katex'),
            mathBlock: getStyle('.document-sheet .math-block'),
            mathInline: getStyle('.document-sheet .math-inline'),
            details: getStyle('.document-sheet .markdown-content details'),
            summary: getStyle('.document-sheet .markdown-content summary'),
            sheetHeader: getStyle('.document-sheet-header'),
            sheetFooter: getStyle('.document-sheet-footer')
          }
        };
      })()`,
      returnByValue: true,
    });

    const fRes = faithfulInspection.result.value;
    console.log('Faithful Mode Document Sheet Inspection:');
    console.log('  - Document Sheet Background:', fRes.documentSheet.sheet.backgroundColor);
    console.log('  - H1 Heading Color:', fRes.documentSheet.h1?.color);
    console.log('  - Paragraph Body Color:', fRes.documentSheet.p?.color);
    console.log('  - Strong Bold Color:', fRes.documentSheet.strong?.color);
    console.log('  - Table TH Background & Color:', fRes.documentSheet.th?.backgroundColor, fRes.documentSheet.th?.color);
    console.log('  - Table TD Even Background & Color:', fRes.documentSheet.evenTd?.backgroundColor, fRes.documentSheet.evenTd?.color);
    console.log('  - Blockquote Background & Color:', fRes.documentSheet.blockquote?.backgroundColor, fRes.documentSheet.blockquote?.color);
    console.log('  - Inline Code Background & Color:', fRes.documentSheet.inlineCode?.backgroundColor, fRes.documentSheet.inlineCode?.color);
    console.log('  - Code Block Pre Background & Color:', fRes.documentSheet.pre?.backgroundColor, fRes.documentSheet.pre?.color);
    console.log('  - KaTeX Math Color:', fRes.documentSheet.katex?.color);
    console.log('  - Math Block Background & Color:', fRes.documentSheet.mathBlock?.backgroundColor, fRes.documentSheet.mathBlock?.color);

    console.log('\nApp Interface Inspection (Dark Theme Preservation):');
    console.log('  - Body Background & Color:', fRes.appInterface.body.backgroundColor, fRes.appInterface.body.color);
    console.log('  - Brand Title Color:', fRes.appInterface.brandTitle.color);
    console.log('  - Editor Textarea Color:', fRes.appInterface.editor.color);

    // Capture Faithful Mode Screenshot
    const ssFaithful = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const ssFaithfulPath = path.join(__dirname, 'screenshot-faithful-dark-interface.png');
    fs.writeFileSync(ssFaithfulPath, Buffer.from(ssFaithful.data, 'base64'));
    console.log(`Saved Faithful Mode Screenshot to: ${ssFaithfulPath}`);

    // 7. Switch to Study Notes Mode
    console.log('\n[Step 7] Switching to Study Notes Mode...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const tabs = document.querySelectorAll('.mode-tab');
        if (tabs && tabs[1]) {
          tabs[1].click();
          return { clicked: true };
        }
        return { error: 'Tab 2 not found' };
      })()`,
      returnByValue: true,
    });
    await new Promise((r) => setTimeout(r, 1000));

    // 8. Inspect Computed Styles in Study Notes Mode
    console.log('[Step 8] Auditing Computed Styles & Contrast under Study Notes Mode...');
    const notesInspection = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const getStyle = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = window.getComputedStyle(el);
          return {
            color: cs.color,
            backgroundColor: cs.backgroundColor,
            fontWeight: cs.fontWeight
          };
        };

        return {
          sheet: getStyle('.document-sheet'),
          h1: getStyle('.document-sheet .markdown-content h1'),
          h2: getStyle('.document-sheet .markdown-content h2'),
          p: getStyle('.document-sheet .markdown-content p'),
          strong: getStyle('.document-sheet .markdown-content strong'),
          calloutBox: getStyle('.document-sheet .markdown-content blockquote'),
          calloutText: getStyle('.document-sheet .markdown-content blockquote p'),
          checklistLi: getStyle('.document-sheet .markdown-content ul li'),
          detailsSummary: getStyle('.document-sheet .markdown-content summary'),
          detailsBox: getStyle('.document-sheet .markdown-content details')
        };
      })()`,
      returnByValue: true,
    });
    const nRes = notesInspection.result.value;
    console.log('Study Notes Mode Inspection:');
    console.log('  - Study Notes H1:', nRes.h1?.color);
    console.log('  - Study Notes Takeaways/P:', nRes.p?.color);
    console.log('  - Study Notes Callout Box:', nRes.calloutBox?.backgroundColor, nRes.calloutText?.color);
    console.log('  - Study Notes Checklist Item:', nRes.checklistLi?.color);
    console.log('  - Study Notes Source Details Summary:', nRes.detailsSummary?.color);

    // Capture Study Notes Screenshot
    const ssNotes = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const ssNotesPath = path.join(__dirname, 'screenshot-notes-dark-interface.png');
    fs.writeFileSync(ssNotesPath, Buffer.from(ssNotes.data, 'base64'));
    console.log(`Saved Study Notes Mode Screenshot to: ${ssNotesPath}`);

    // 9. Switch to A4 Sheet View Simulation
    console.log('\n[Step 9] Toggling A4 Sheet View Simulation...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('.print-toggle-btn');
        if (btn) btn.click();
      })()`,
    });
    await new Promise((r) => setTimeout(r, 600));

    const ssA4 = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const ssA4Path = path.join(__dirname, 'screenshot-a4-simulation-dark-interface.png');
    fs.writeFileSync(ssA4Path, Buffer.from(ssA4.data, 'base64'));
    console.log(`Saved A4 Sheet View Screenshot to: ${ssA4Path}`);

    // 10. Generate PDF through Native Print Workflow
    console.log('\n[Step 10] Generating Production Vector PDF via Chrome Page.printToPDF...');
    const printPdfRes = await sendCommand('Page.printToPDF', {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
    });
    const pdfBuf = Buffer.from(printPdfRes.data, 'base64');
    const pdfOutPath = path.join(__dirname, 'verified-contrast.pdf');
    fs.writeFileSync(pdfOutPath, pdfBuf);
    console.log(`Saved Verified Vector PDF (${(pdfBuf.length / 1024).toFixed(2)} KB) to: ${pdfOutPath}`);

    // 11. Calculate WCAG Contrast Ratios
    const whitePaper: [number, number, number] = [255, 255, 255];
    const bodyRgb = parseRgb(fRes.documentSheet.p?.color || 'rgb(15, 23, 42)');
    const h1Rgb = parseRgb(fRes.documentSheet.h1?.color || 'rgb(15, 23, 42)');
    const linkRgb = parseRgb(fRes.documentSheet.link?.color || 'rgb(29, 78, 216)');
    const inlineCodeRgb = parseRgb(fRes.documentSheet.inlineCode?.color || 'rgb(15, 23, 42)');
    const blockquoteTextRgb = parseRgb(fRes.documentSheet.blockquoteP?.color || 'rgb(51, 65, 85)');
    const blockquoteBgRgb = parseRgb(fRes.documentSheet.blockquote?.backgroundColor || 'rgb(248, 250, 252)');
    const katexRgb = parseRgb(fRes.documentSheet.katex?.color || 'rgb(15, 23, 42)');
    const mathBlockBgRgb = parseRgb(fRes.documentSheet.mathBlock?.backgroundColor || 'rgb(253, 244, 255)');

    const contrastAudit = {
      bodyTextOnWhite: {
        color: fRes.documentSheet.p?.color,
        ratio: getContrastRatio(bodyRgb, whitePaper),
        wcagPassAA: getContrastRatio(bodyRgb, whitePaper) >= 4.5,
        wcagPassAAA: getContrastRatio(bodyRgb, whitePaper) >= 7.0,
      },
      h1HeadingOnWhite: {
        color: fRes.documentSheet.h1?.color,
        ratio: getContrastRatio(h1Rgb, whitePaper),
        wcagPassAA: getContrastRatio(h1Rgb, whitePaper) >= 4.5,
        wcagPassAAA: getContrastRatio(h1Rgb, whitePaper) >= 7.0,
      },
      linksOnWhite: {
        color: fRes.documentSheet.link?.color,
        ratio: getContrastRatio(linkRgb, whitePaper),
        wcagPassAA: getContrastRatio(linkRgb, whitePaper) >= 4.5,
        wcagPassAAA: getContrastRatio(linkRgb, whitePaper) >= 7.0,
      },
      inlineCodeOnWhite: {
        color: fRes.documentSheet.inlineCode?.color,
        ratio: getContrastRatio(inlineCodeRgb, whitePaper),
        wcagPassAA: getContrastRatio(inlineCodeRgb, whitePaper) >= 4.5,
        wcagPassAAA: getContrastRatio(inlineCodeRgb, whitePaper) >= 7.0,
      },
      blockquoteTextOnCalloutBg: {
        color: fRes.documentSheet.blockquoteP?.color,
        bg: fRes.documentSheet.blockquote?.backgroundColor,
        ratio: getContrastRatio(blockquoteTextRgb, blockquoteBgRgb),
        wcagPassAA: getContrastRatio(blockquoteTextRgb, blockquoteBgRgb) >= 4.5,
        wcagPassAAA: getContrastRatio(blockquoteTextRgb, blockquoteBgRgb) >= 7.0,
      },
      katexOnMathBlockBg: {
        color: fRes.documentSheet.katex?.color,
        bg: fRes.documentSheet.mathBlock?.backgroundColor,
        ratio: getContrastRatio(katexRgb, mathBlockBgRgb),
        wcagPassAA: getContrastRatio(katexRgb, mathBlockBgRgb) >= 4.5,
        wcagPassAAA: getContrastRatio(katexRgb, mathBlockBgRgb) >= 7.0,
      },
      appDarkInterfaceIntegrity: {
        bodyBg: fRes.appInterface.body.backgroundColor,
        bodyText: fRes.appInterface.body.color,
        isDarkBg: parseRgb(fRes.appInterface.body.backgroundColor)[0] < 50,
        isLightText: parseRgb(fRes.appInterface.body.color)[0] > 200,
      },
    };

    console.log('\n=== Contrast Ratio Audit Results ===');
    console.log(JSON.stringify(contrastAudit, null, 2));

    // Save Evidence
    const fullEvidence = {
      timestamp: new Date().toISOString(),
      contrastAudit,
      faithfulModeDetails: fRes,
      studyNotesDetails: nRes,
      screenshots: {
        faithful: ssFaithfulPath,
        studyNotes: ssNotesPath,
        a4Simulation: ssA4Path,
      },
      pdf: {
        path: pdfOutPath,
        sizeKb: Number((pdfBuf.length / 1024).toFixed(2)),
      },
    };

    const evidencePath = path.join(__dirname, 'CONTRAST_VERIFICATION.json');
    fs.writeFileSync(evidencePath, JSON.stringify(fullEvidence, null, 2));
    console.log(`\nWrote complete verification evidence to: ${evidencePath}`);
  } finally {
    if (ws) ws.close();
    if (chromeProcess) chromeProcess.kill();
    if (viteProcess) viteProcess.kill();
    // remove temp profile dir
    try {
      if (fs.existsSync(profileDir)) {
        fs.rmSync(profileDir, { recursive: true, force: true });
      }
    } catch {
      // ignore
    }
  }

  console.log('\n=== Verification Script Finished Cleanly ===');
  process.exit(0);
}

runContrastVerification().catch((err) => {
  console.error('Fatal error during contrast verification:', err);
  process.exit(1);
});
