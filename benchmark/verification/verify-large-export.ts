import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

async function runVerification() {
  console.log('=== StudyPDF Large Document Export & Code-Wrapping Verification ===\n');

  const port = 4176;
  const cdpPort = 9245;
  const appUrl = `http://127.0.0.1:${port}`;
  const profileDir = path.join(__dirname, '.temp-large-export-profile');

  const fullSourcePath = path.join(__dirname, 'full-user-source.md');
  const sourceContent = fs.readFileSync(fullSourcePath, 'utf8');
  console.log(`[Setup] Loaded full user source input (${sourceContent.length} characters)`);

  const viteBin = process.platform === 'win32'
    ? path.resolve('node_modules/.bin/vite.cmd')
    : path.resolve('node_modules/.bin/vite');

  const viteProcess = spawn(viteBin, ['preview', '--port', String(port), '--host', '127.0.0.1', '--strictPort'], {
    shell: true,
    stdio: 'ignore',
  });

  let chromeProcess: any = null;

  try {
    await waitHttpOk(appUrl);
    console.log(`[Step 1] Vite preview server is ready at ${appUrl}`);

    const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    chromeProcess = spawn(
      chromePath,
      [
        '--headless=new',
        `--remote-debugging-port=${cdpPort}`,
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${profileDir}`,
        '--disable-gpu',
        '--window-size=1440,1800',
      ],
      { stdio: 'ignore' }
    );

    await waitHttpOk(`http://127.0.0.1:${cdpPort}/json/version`);
    console.log(`[Step 2] Connected to Chrome DevTools Protocol`);

    const listRes = await fetch(`http://127.0.0.1:${cdpPort}/json`);
    const targets = (await listRes.json()) as any[];
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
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

    // Emulate on-screen with dark theme preference
    await sendCommand('Emulation.setEmulatedMedia', {
      media: 'screen',
      features: [{ name: 'prefers-color-scheme', value: 'dark' }],
    });

    console.log(`[Step 3] Navigating to ${appUrl}...`);
    await sendCommand('Page.navigate', { url: appUrl });
    await new Promise((r) => setTimeout(r, 1500));

    // Step 4: Paste large text into textarea via React native setter
    console.log('[Step 4] Pasting large markdown input into application...');
    const pasteRes = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const textarea = document.getElementById('markdown-editor');
        if (!textarea) return { error: 'Textarea not found' };
        
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeSetter.call(textarea, ${JSON.stringify(sourceContent)});
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        return { success: true, charCount: textarea.value.length };
      })()`,
      returnByValue: true,
    });
    console.log('[Step 4] Input result:', pasteRes.result.value);

    await new Promise((r) => setTimeout(r, 1200));

    // Step 5: Check Faithful on-screen horizontal overflow
    console.log('[Step 5] Checking on-screen preview horizontal overflow in Faithful mode...');
    const overflowCheck = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const previewBody = document.querySelector('.preview-body');
        const documentSheet = document.querySelector('.document-sheet');
        const pres = Array.from(document.querySelectorAll('.document-sheet .markdown-content pre'));
        
        const preOverflows = pres.map((pre, idx) => {
          return {
            index: idx,
            clientWidth: pre.clientWidth,
            scrollWidth: pre.scrollWidth,
            hasOverflow: pre.scrollWidth > pre.clientWidth + 1,
            sample: pre.innerText.slice(0, 60).replace(/\\n/g, ' ')
          };
        });

        return {
          previewBodyScrollWidth: previewBody?.scrollWidth,
          previewBodyClientWidth: previewBody?.clientWidth,
          previewBodyHasHorizontalScroll: previewBody ? (previewBody.scrollWidth > previewBody.clientWidth) : null,
          sheetScrollWidth: documentSheet?.scrollWidth,
          sheetClientWidth: documentSheet?.clientWidth,
          sheetHasHorizontalScroll: documentSheet ? (documentSheet.scrollWidth > documentSheet.clientWidth) : null,
          totalCodeBlocks: pres.length,
          preOverflowCount: preOverflows.filter(p => p.hasOverflow).length,
          overflowingPres: preOverflows.filter(p => p.hasOverflow)
        };
      })()`,
      returnByValue: true,
    });
    console.log('[Step 5] Faithful Mode Overflow Check:', JSON.stringify(overflowCheck.result.value, null, 2));

    // Step 6: Switch to Exam Study Notes mode
    console.log('[Step 6] Switching to Exam Study Notes mode...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const tabs = document.querySelectorAll('.mode-tab');
        if (tabs && tabs[1]) {
          tabs[1].click();
          return { clicked: true, tabText: tabs[1].textContent };
        }
        return { error: 'Mode tab 1 not found' };
      })()`,
      returnByValue: true,
    });

    await new Promise((r) => setTimeout(r, 1500));

    // Step 7: Check Study Notes mode on-screen overflow (including details pre)
    console.log('[Step 7] Checking on-screen preview horizontal overflow in Study Notes mode...');
    const notesOverflowCheck = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const previewBody = document.querySelector('.preview-body');
        const documentSheet = document.querySelector('.document-sheet');
        const pres = Array.from(document.querySelectorAll('.document-sheet .markdown-content pre'));
        const detailsPres = Array.from(document.querySelectorAll('.document-sheet .markdown-content details pre'));
        
        const preOverflows = pres.map((pre, idx) => {
          return {
            index: idx,
            isDetailsPre: detailsPres.includes(pre),
            clientWidth: pre.clientWidth,
            scrollWidth: pre.scrollWidth,
            hasOverflow: pre.scrollWidth > pre.clientWidth + 1,
            sample: pre.innerText.slice(0, 60).replace(/\\n/g, ' ')
          };
        });

        const sheetRect = documentSheet ? documentSheet.getBoundingClientRect() : { right: 0 };
        const allElements = Array.from(documentSheet ? documentSheet.querySelectorAll('*') : []);
        const overflowingElements = allElements
          .filter(el => el.getBoundingClientRect().right > sheetRect.right + 1)
          .map(el => ({
            tag: el.tagName,
            className: el.className,
            right: el.getBoundingClientRect().right,
            sheetRight: sheetRect.right,
            diff: el.getBoundingClientRect().right - sheetRect.right,
            text: (el.innerText || '').slice(0, 50)
          }));

        return {
          previewBodyScrollWidth: previewBody?.scrollWidth,
          previewBodyClientWidth: previewBody?.clientWidth,
          previewBodyHasHorizontalScroll: previewBody ? (previewBody.scrollWidth > previewBody.clientWidth) : null,
          sheetScrollWidth: documentSheet?.scrollWidth,
          sheetClientWidth: documentSheet?.clientWidth,
          sheetHasHorizontalScroll: documentSheet ? (documentSheet.scrollWidth > documentSheet.clientWidth) : null,
          totalCodeBlocks: pres.length,
          preOverflowCount: preOverflows.filter(p => p.hasOverflow).length,
          overflowingPres: preOverflows.filter(p => p.hasOverflow),
          overflowingElements: overflowingElements.slice(0, 10)
        };
      })()`,
      returnByValue: true,
    });
    console.log('[Step 7] Study Notes Mode Overflow Check:', JSON.stringify(notesOverflowCheck.result.value, null, 2));

    // Capture on-screen preview screenshot
    const onScreenScreenshot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(__dirname, 'screenshot-large-preview-onscreen.png'), Buffer.from(onScreenScreenshot.data, 'base64'));
    console.log('[Step 7] Saved screenshot-large-preview-onscreen.png');

    // Step 8: Export Production PDF
    console.log('\n[Step 8] Exporting PDF via Chrome Print with production print styles...');
    await sendCommand('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise((r) => setTimeout(r, 1000));

    // A4 dimensions: 8.27 x 11.69 inches
    // Margins: 18mm top (0.708in), 16mm right (0.63in), 20mm bottom (0.787in), 16mm left (0.63in)
    const pdfResult = await sendCommand('Page.printToPDF', {
      landscape: false,
      displayHeaderFooter: false,
      printBackground: true,
      preferCSSPageSize: true,
      paperWidth: 8.27,
      paperHeight: 11.69,
      marginTop: 0.708,
      marginBottom: 0.787,
      marginLeft: 0.63,
      marginRight: 0.63,
      transferMode: 'ReturnAsBase64',
    });

    const pdfBuffer = Buffer.from(pdfResult.data, 'base64');
    const pdfOutputPath = path.join(__dirname, 'verified-large-export.pdf');
    fs.writeFileSync(pdfOutputPath, pdfBuffer);

    const pdfStats = fs.statSync(pdfOutputPath);
    console.log(`[Step 8] Generated PDF: ${pdfOutputPath}`);
    console.log(`[Step 8] File Size: ${pdfStats.size} bytes (${(pdfStats.size / 1024).toFixed(2)} KB)`);

    // Verify page count
    const pdfStr = pdfBuffer.toString('latin1');
    const pageMatches = pdfStr.match(/\/Type\s*\/Page\b/g);
    const pageCount = pageMatches ? pageMatches.length : 0;
    console.log(`[Step 8] Page Count: ${pageCount} pages`);

    ws.close();
  } finally {
    if (chromeProcess) chromeProcess.kill();
    viteProcess.kill();
    try {
      if (fs.existsSync(profileDir)) fs.rmSync(profileDir, { recursive: true, force: true });
    } catch {}
  }
}

runVerification().catch(console.error);
