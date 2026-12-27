import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const TEMP_DIR = path.join(os.tmpdir(), 'studypdf-icon-gen');
const RES_DIR = path.resolve('android/app/src/main/res');

if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const DENSITIES = [
  { name: 'mipmap-mdpi', iconSize: 48, fgSize: 108 },
  { name: 'mipmap-hdpi', iconSize: 72, fgSize: 162 },
  { name: 'mipmap-xhdpi', iconSize: 96, fgSize: 216 },
  { name: 'mipmap-xxhdpi', iconSize: 144, fgSize: 324 },
  { name: 'mipmap-xxxhdpi', iconSize: 192, fgSize: 432 },
];

// Folio artwork paths
const FOLIO_ART = `
  <path d="M13.5 9.75h9.9l6.6 6.72v13.78H13.5V9.75Z" fill="#FFFFFF"/>
  <path d="M23.4 9.75v6.72h6.6l-6.6-6.72Z" fill="#C7D2FE"/>
  <path d="M17.4 20.6h9.2M17.4 24.35h5.6" stroke="#6D5DFB" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M10 30.25h20" stroke="#94A3B8" stroke-width="1.4" stroke-linecap="round"/>
  <circle cx="27.8" cy="30.25" r="1.25" fill="#3B82F6"/>
`;

function generateHtml(type, size) {
  let content = '';
  if (type === 'square') {
    // Legacy square/rounded icon with #0B1020 background
    content = `
      <div style="width:${size}px; height:${size}px; background:#0B1020; border-radius:${Math.round(size * 0.22)}px; overflow:hidden; display:flex; align-items:center; justify-content:center;">
        <svg viewBox="0 0 40 40" style="width:${Math.round(size * 0.72)}px; height:${Math.round(size * 0.72)}px;" fill="none">
          ${FOLIO_ART}
        </svg>
      </div>
    `;
  } else if (type === 'round') {
    // Circular icon with #0B1020 background
    content = `
      <div style="width:${size}px; height:${size}px; background:#0B1020; border-radius:50%; overflow:hidden; display:flex; align-items:center; justify-content:center;">
        <svg viewBox="0 0 40 40" style="width:${Math.round(size * 0.65)}px; height:${Math.round(size * 0.65)}px;" fill="none">
          ${FOLIO_ART}
        </svg>
      </div>
    `;
  } else if (type === 'foreground') {
    // Adaptive foreground (transparent background, art inside 66dp of 108dp viewport)
    const artScale = (size * 66 / 108) * 0.85;
    content = `
      <div style="width:${size}px; height:${size}px; background:transparent; display:flex; align-items:center; justify-content:center;">
        <svg viewBox="0 0 40 40" style="width:${Math.round(artScale)}px; height:${Math.round(artScale)}px;" fill="none">
          ${FOLIO_ART}
        </svg>
      </div>
    `;
  }

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: transparent; overflow: hidden; width: ${size}px; height: ${size}px; }
</style>
</head>
<body>
  ${content}
</body>
</html>`;
}

function captureScreenshot(htmlPath, outPngPath, size) {
  const profileDir = path.join(TEMP_DIR, 'profile_' + Date.now() + '_' + Math.random().toString(36).slice(2));
  execFileSync(EDGE_PATH, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--default-background-color=00000000',
    `--window-size=${size},${size}`,
    `--user-data-dir=${profileDir}`,
    `--screenshot=${outPngPath}`,
    `file://${htmlPath}`
  ]);
  try {
    fs.rmSync(profileDir, { recursive: true, force: true });
  } catch  {}
}

console.log('Generating Android branded launcher PNG assets...');

for (const density of DENSITIES) {
  const targetDir = path.join(RES_DIR, density.name);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // 1. ic_launcher.png
  const sqHtml = path.join(TEMP_DIR, `sq_${density.iconSize}.html`);
  const sqOut = path.join(targetDir, 'ic_launcher.png');
  fs.writeFileSync(sqHtml, generateHtml('square', density.iconSize));
  captureScreenshot(sqHtml, sqOut, density.iconSize);

  // 2. ic_launcher_round.png
  const rdHtml = path.join(TEMP_DIR, `rd_${density.iconSize}.html`);
  const rdOut = path.join(targetDir, 'ic_launcher_round.png');
  fs.writeFileSync(rdHtml, generateHtml('round', density.iconSize));
  captureScreenshot(rdHtml, rdOut, density.iconSize);

  // 3. ic_launcher_foreground.png
  const fgHtml = path.join(TEMP_DIR, `fg_${density.fgSize}.html`);
  const fgOut = path.join(targetDir, 'ic_launcher_foreground.png');
  fs.writeFileSync(fgHtml, generateHtml('foreground', density.fgSize));
  captureScreenshot(fgHtml, fgOut, density.fgSize);

  console.log(`Generated ${density.name} (icon: ${density.iconSize}px, fg: ${density.fgSize}px)`);
}

console.log('All launcher icons generated successfully!');
