import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

async function diagnose() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const htmlTestPath = path.resolve('benchmark/feasibility/client-direct-export-test.html').replace(/\\/g, '/');
  const tempProfile = path.resolve('benchmark/feasibility/.chrome-temp-diag').replace(/\\/g, '/');
  const port = 9444;

  if (fs.existsSync(tempProfile)) {
    try { fs.rmSync(tempProfile, { recursive: true, force: true }); } catch {}
  }
  fs.mkdirSync(tempProfile, { recursive: true });

  const chromeProcess = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    `--user-data-dir=${tempProfile}`,
    '--allow-file-access-from-files',
    '--disable-web-security',
    `--remote-debugging-port=${port}`,
    '--no-first-run',
    '--no-default-browser-check',
    `file:///${htmlTestPath}`,
  ]);

  await new Promise((r) => setTimeout(r, 2000));

  try {
    const listRes = await fetch(`http://127.0.0.1:${port}/json`);
    const tabs = await listRes.json();
    const targetTab = tabs.find((t: any) => t.type === 'page');

    const ws = new WebSocket(targetTab.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 1;
    function sendCommand(method: string, params: any = {}): Promise<any> {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (evt: MessageEvent) => {
          const data = JSON.parse(evt.data);
          if (data.id === id) {
            ws.removeEventListener('message', handler);
            resolve(data.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await sendCommand('Runtime.enable');

    const steps = [
      'typeof window.html2canvas',
      'typeof window.jspdf',
      'typeof window.jspdf.jsPDF',
      'document.getElementById("document-to-export") !== null',
      '(() => { try { const p = new window.jspdf.jsPDF(); return "new jsPDF succeeded"; } catch(e) { return "new jsPDF error: " + e.message; } })()',
      '(() => { try { const el = document.getElementById("document-to-export"); return el.innerText.length; } catch(e) { return e.message; } })()',
      'window.runDirectExport ? "function exists" : "missing"',
    ];

    for (const expr of steps) {
      const res = await sendCommand('Runtime.evaluate', { expression: expr, returnByValue: true });
      console.log(`[EVAL] ${expr} =>`, res?.result?.value);
    }

    // Now test html2canvas standalone call
    console.log('Testing html2canvas render...');
    const h2cRes = await sendCommand('Runtime.evaluate', {
      expression: 'window.html2canvas(document.getElementById("document-to-export"), { scale: 1, useCORS: true, logging: true }).then(c => ({ w: c.width, h: c.height })).catch(e => ({ error: e.message }))',
      awaitPromise: true,
      returnByValue: true
    });
    console.log('[EVAL] html2canvas result =>', h2cRes?.result?.value);

    console.log('Testing window.runDirectExport()...');
    const exportRes = await sendCommand('Runtime.evaluate', {
      expression: 'window.runDirectExport()',
      awaitPromise: true,
      returnByValue: true
    });
    console.log('[EVAL] runDirectExport returned:', exportRes?.exceptionDetails ? exportRes.exceptionDetails : 'SUCCESS');
    if (exportRes?.result?.value) {
      const val = exportRes.result.value;
      console.log(`Duration: ${val.durationMs} ms, Pages: ${val.pageCount}, Canvas: ${val.canvasWidth}x${val.canvasHeight}`);
      const pdfBuf = Buffer.from(val.pdfBase64, 'base64');
      const outPath = path.resolve('benchmark/output/feasibility-canvas-direct.pdf');
      fs.writeFileSync(outPath, pdfBuf);
      console.log(`Saved feasibility-canvas-direct.pdf (${(pdfBuf.length / 1024).toFixed(2)} KB)`);
    }

    ws.close();
  } finally {
    chromeProcess.kill();
  }
}

diagnose().catch(console.error);
