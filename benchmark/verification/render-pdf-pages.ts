import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function waitHttpOk(url: string, timeoutMs = 10000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timeout waiting for HTTP OK: ${url}`);
}

async function capturePage(pageNum: number) {
  const cdpPort = 9235 + pageNum;
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const profileDir = path.join(__dirname, `.temp-render-profile-${pageNum}`);
  const pdfPath = path.resolve(__dirname, 'verified-contrast.pdf');
  const fileUrl = 'file:///' + pdfPath.replace(/\\/g, '/') + `#page=${pageNum}`;

  const chromeProcess = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${profileDir}`,
      '--disable-gpu',
      '--window-size=1280,1800',
      fileUrl,
    ],
    { stdio: 'ignore' }
  );

  try {
    await waitHttpOk(`http://127.0.0.1:${cdpPort}/json/version`);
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
    await new Promise((r) => setTimeout(r, 2500)); // wait for PDF viewer to render page

    const ss = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const outPng = path.join(__dirname, `verified-contrast-page-${pageNum}.png`);
    fs.writeFileSync(outPng, Buffer.from(ss.data, 'base64'));
    console.log(`Saved Page ${pageNum} view to: ${outPng}`);

    ws.close();
  } finally {
    chromeProcess.kill();
    try {
      if (fs.existsSync(profileDir)) fs.rmSync(profileDir, { recursive: true, force: true });
    } catch {}
  }
}

async function renderPdf() {
  await capturePage(4);
  await capturePage(5);
  await capturePage(6);
}

renderPdf().catch(console.error);

