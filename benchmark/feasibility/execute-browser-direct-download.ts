import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

async function run() {
  console.log('Launching Headless Chrome with CDP to test browser client-side direct PDF generation...');

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const htmlTestPath = path.resolve('benchmark/feasibility/client-direct-export-test.html').replace(/\\/g, '/');
  const tempProfile = path.resolve('benchmark/feasibility/.chrome-temp').replace(/\\/g, '/');
  const port = 9333;

  if (fs.existsSync(tempProfile)) {
    try {
      fs.rmSync(tempProfile, { recursive: true, force: true });
    } catch {}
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

  // Wait 2.0 seconds for Chrome CDP server to be ready
  await new Promise((r) => setTimeout(r, 2000));

  try {
    const listRes = await fetch(`http://127.0.0.1:${port}/json`);
    const tabs = await listRes.json();
    const targetTab = tabs.find((t: any) => t.type === 'page');

    if (!targetTab || !targetTab.webSocketDebuggerUrl) {
      throw new Error('No page tab found with webSocketDebuggerUrl');
    }

    console.log('Connecting to Chrome Page via WebSocket CDP...');
    const ws = new WebSocket(targetTab.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    ws.addEventListener('message', (evt: MessageEvent) => {
      const msg = JSON.parse(evt.data);
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args.map((a: any) => a.value ?? a.description).join(' ');
        console.log(`[Browser Console]: ${text}`);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        console.error(`[Browser Exception]:`, msg.params.exceptionDetails);
      }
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

    console.log('Executing window.runDirectExport() inside Chrome...');
    const evalResult = await sendCommand('Runtime.evaluate', {
      expression: 'window.runDirectExport()',
      awaitPromise: true,
      returnByValue: true,
    });

    if (evalResult?.exceptionDetails) {
      console.error('Browser evaluation threw an error:', evalResult.exceptionDetails);
    } else {
      const data = evalResult?.result?.value;
      console.log(`Direct Export succeeded inside browser!`);
      console.log(`Execution time: ${data.durationMs?.toFixed(2)} ms`);
      console.log(`Page count: ${data.pageCount}`);
      console.log(`Canvas resolution: ${data.canvasWidth} x ${data.canvasHeight}`);

      const pdfBuf = Buffer.from(data.pdfBase64, 'base64');
      const outPath = path.resolve('benchmark/output/feasibility-canvas-direct.pdf');
      fs.writeFileSync(outPath, pdfBuf);
      console.log(`Saved client-side direct PDF: ${outPath}`);
      console.log(`File size: ${(pdfBuf.length / 1024).toFixed(2)} KB`);
    }

    ws.close();
  } finally {
    chromeProcess.kill();
  }
}

run().catch((err) => {
  console.error('Error executing browser direct download:', err);
  process.exit(1);
});
