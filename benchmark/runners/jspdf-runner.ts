import { jsPDF } from 'jspdf';
import fs from 'node:fs';
import path from 'node:path';

async function run() {
  console.log('Testing jsPDF with Bengali font...');
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const fontPath = path.resolve('benchmark/fonts/AnekBangla.ttf');
  const fontBytes = fs.readFileSync(fontPath);
  const fontBase64 = fontBytes.toString('base64');

  doc.addFileToVFS('AnekBangla.ttf', fontBase64);
  doc.addFont('AnekBangla.ttf', 'AnekBangla', 'normal');
  doc.setFont('AnekBangla');

  const start = performance.now();

  doc.setFontSize(18);
  doc.text('CS 301: Algorithms & Data Structures (স্টাডি নোটস)', 40, 50);

  doc.setFontSize(12);
  doc.text('1. Bengali Script Fidelity Test (বাংলা লিপি ও যুক্তাক্ষর পরীক্ষা)', 40, 80);

  doc.setFontSize(10);
  const bengaliWords = [
    'কি (ki) - Expected: ি before ক',
    'বিজ্ঞান (bijnan) - Expected: বি + জ্ঞা + ন',
    'পরীক্ষা (porikkha) - Expected: প + রী + ক্ষা',
    'সত্ত্ব (sottwo) - Expected: স + ত্ত্ব',
    'অঙ্ক (ongko) - Expected: অ + ঙ্ক',
    'ব্রাহ্মণ (brahmon) - Expected: ব্রা + হ্ম + ণ',
  ];

  let y = 110;
  for (const word of bengaliWords) {
    doc.text(word, 40, y);
    y += 20;
  }

  // English & Markdown-like table simulation in jsPDF
  doc.setFontSize(14);
  doc.text('2. Sorting Algorithms Table Simulation', 40, y + 20);
  y += 45;

  const tableData = [
    ['Algorithm', 'Best', 'Average', 'Worst', 'Space', 'Stable?'],
    ['Quicksort', 'O(n log n)', 'O(n log n)', 'O(n^2)', 'O(log n)', 'No'],
    ['Mergesort', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', 'Yes'],
    ['Heapsort', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(1)', 'No'],
    ['Bubble Sort (বাবল সর্ট)', 'O(n)', 'O(n^2)', 'O(n^2)', 'O(1)', 'Yes'],
  ];

  const colWidths = [120, 75, 75, 75, 60, 50];
  for (const row of tableData) {
    let x = 40;
    for (let c = 0; c < row.length; c++) {
      doc.text(row[c], x, y);
      x += colWidths[c];
    }
    y += 18;
  }

  // Code block simulation
  y += 20;
  doc.setFontSize(12);
  doc.text('3. Code Block with Long Line', 40, y);
  y += 20;
  doc.setFontSize(8);
  const codeLines = [
    'export class PriorityTaskScheduler<TTaskPayload extends { id: string; priority: number; timestamp: number }> {',
    '  // Exceptionally long line test for jsPDF wrapping:',
    '  public enqueueWithAutomaticPreemptionThreshold(task: TTaskPayload, options: { bypassQueueIfHighPriority: boolean; maxQueueRetentionDurationMs: number }): boolean {',
    '    if (task.priority > 9000 && options.bypassQueueIfHighPriority) return true;',
    '    return false;',
    '  }',
    '}',
  ];

  for (const line of codeLines) {
    doc.text(line, 40, y);
    y += 14;
  }

  const duration = (performance.now() - start).toFixed(2);
  const outputPath = path.resolve('benchmark/output/jspdf-sample.pdf');
  fs.writeFileSync(outputPath, Buffer.from(doc.output('arraybuffer')));
  const stats = fs.statSync(outputPath);

  console.log(`Successfully generated jsPDF sample: ${outputPath}`);
  console.log(`Render time: ${duration} ms`);
  console.log(`File size: ${(stats.size / 1024).toFixed(2)} KB`);
}

run().catch((err) => {
  console.error('Error running jsPDF benchmark:', err);
  process.exit(1);
});
