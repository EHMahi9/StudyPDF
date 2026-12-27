const path = require('path');
const puppeteer = require(path.resolve(__dirname, '../artifacts/mermaid-validation/tool/node_modules/puppeteer'));

async function main() {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  const htmlPath = path.resolve(__dirname, '../artifacts/code-audit-semantic.html');
  await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle0' });

  const pdfPath = path.resolve(__dirname, '../artifacts/code-audit-browser-print.pdf');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' }
  });

  await browser.close();
  console.log('Successfully generated browser print PDF via Chromium at:', pdfPath);
}

main().catch(console.error);
