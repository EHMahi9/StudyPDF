const path = require('path');
const puppeteer = require(path.resolve(__dirname, '../artifacts/mermaid-validation/tool/node_modules/puppeteer'));

const VIEWPORTS = [
  { name: '320x640', width: 320, height: 640 },
  { name: '360x800', width: 360, height: 800 },
  { name: '390x844', width: 390, height: 844 },
  { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1279x800', width: 1279, height: 800 },
  { name: '1280x800', width: 1280, height: 800 }
];

async function runAudit() {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox']
  });

  const results = [];

  for (const vp of VIEWPORTS) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });

    // Mode 4: Exam revision
    const modeTabs = await page.$$('.mode-tab');
    if (modeTabs.length >= 4) await modeTabs[3].click();
    await new Promise(r => setTimeout(r, 150));

    const check = await page.evaluate((vpWidth, vpHeight) => {
      const getRect = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, height: r.height, left: r.left, right: r.right, width: r.width };
      };

      const cards = Array.from(document.querySelectorAll('.format-card')).map(el => {
        const r = el.getBoundingClientRect();
        return {
          text: el.innerText.split('\n')[0],
          left: Math.round(r.left),
          right: Math.round(r.right),
          width: Math.round(r.width),
          fits: r.right <= vpWidth + 1 && r.left >= 0
        };
      });

      const allCardsFit = cards.length === 4 && cards.every(c => c.fits);
      const docScrollWidth = document.documentElement.scrollWidth;
      const noHorizontalOverflow = docScrollWidth <= vpWidth;
      
      const heuristicBanner = getRect('.heuristic-notice-banner');
      const textareaContainer = getRect('.textarea-container');
      const textarea = getRect('.markdown-textarea');
      const emptyHint = getRect('.editor-empty-hint');
      const workspaceFooter = getRect('.workspace-footer');
      const docTitle = getRect('.document-title');
      const topbar = getRect('.topbar-inner');
      const tabBar = getRect('.mobile-tab-bar');

      // Check vertical ordering and overlaps
      const bannerAboveContainer = heuristicBanner && textareaContainer 
        ? heuristicBanner.bottom <= textareaContainer.top + 1 
        : true;
      const containerAboveFooter = textareaContainer && workspaceFooter 
        ? textareaContainer.bottom <= workspaceFooter.top + 1 
        : true;
      const titleFits = docTitle ? docTitle.right <= vpWidth : true;
      const topbarFits = topbar ? topbar.right <= vpWidth : true;

      // Scroll to bottom and test clearance from tab bar
      let viewportEl = document.querySelector('.workstation-viewport');
      if (vpWidth >= 1280) {
        // desktop sidebar
      } else if (viewportEl) {
        viewportEl.scrollTop = viewportEl.scrollHeight;
      }

      return {
        allCardsFit,
        cards,
        noHorizontalOverflow,
        docScrollWidth,
        bannerAboveContainer,
        containerAboveFooter,
        titleFits,
        topbarFits,
        textareaHeight: textareaContainer ? Math.round(textareaContainer.height) : 0
      };
    }, vp.width, vp.height);

    results.push({ viewport: vp.name, ...check });
    await page.close();
  }

  await browser.close();
  return results;
}

runAudit().then(res => {
  console.log(JSON.stringify(res, null, 2));
}).catch(console.error);
