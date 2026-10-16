import { JSDOM } from 'jsdom';
import { jsPDF } from 'jspdf';
import fs from 'node:fs';
import path from 'node:path';

async function test() {
  console.log('Testing jsPDF.html() in DOM environment...');
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="target" style="width: 400px; padding: 20px;"><h1>StudyPDF Test</h1><p>Testing direct DOM to PDF export with Bengali: বিজ্ঞান ও পরীক্ষা</p></div></body></html>');

  // Provide DOM globals
  (global as any).window = dom.window;
  (global as any).document = dom.window.document;
  try {
    Object.defineProperty(global, 'navigator', { value: dom.window.navigator, configurable: true });
  } catch {}
  (global as any).HTMLElement = dom.window.HTMLElement;
  (global as any).HTMLCanvasElement = dom.window.HTMLCanvasElement;

  const doc = new jsPDF();
  const element = dom.window.document.getElementById('target');

  try {
    await doc.html(element!, {
      callback: (pdf) => {
        const outPath = path.resolve('benchmark/output/jspdf-html-sample.pdf');
        fs.writeFileSync(outPath, Buffer.from(pdf.output('arraybuffer')));
        console.log('Successfully generated jspdf-html-sample.pdf:', outPath);
      },
      x: 10,
      y: 10,
    });
  } catch (err: any) {
    console.error('jsPDF.html error:', err?.message || err);
  }
}

test().catch(console.error);
