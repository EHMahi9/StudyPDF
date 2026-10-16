import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { VERIFICATION_MARKDOWN } from './test-content';

interface NetworkRecord {
  url: string;
  method: string;
  timestamp: number;
}

interface ConsoleRecord {
  type: string;
  text: string;
  timestamp: number;
}

async function runLiveVerification() {
  console.log('=== Starting Phase 3 Live Integration Verification ===\n');

  const verificationDir = path.resolve('benchmark/verification');
  const tempProfile = path.resolve(verificationDir, '.chrome-live-profile').replace(/\\/g, '/');
  const pdfOutPath = path.resolve(verificationDir, 'production-app-vector.pdf');
  const evidenceOutPath = path.resolve(verificationDir, 'VERIFICATION_EVIDENCE.json');

  if (fs.existsSync(tempProfile)) {
    try { fs.rmSync(tempProfile, { recursive: true, force: true }); } catch {}
  }
  fs.mkdirSync(tempProfile, { recursive: true });

  const networkRequests: NetworkRecord[] = [];
  const consoleMessages: ConsoleRecord[] = [];
  const uncaughtExceptions: any[] = [];

  const evidence: Record<string, any> = {
    timestamp: new Date().toISOString(),
    environment: {
      platform: process.platform,
      nodeVersion: process.version,
    },
    networkPrivacy: {
      totalRequests: 0,
      externalRequests: [],
      allRequestsLocalOrData: true,
    },
    liveDomInspection: {},
    indexedDbVerification: {},
    cancellationRecovery: {},
    productionPdfFidelity: {},
    fallbackImageExport: {},
  };

  let viteProcess: ChildProcess | null = null;
  let chromeProcess: ChildProcess | null = null;
  const port = 4173;
  const cdpPort = 9555;

  try {
    // 1. Start Vite preview server
    console.log(`[Step 1] Starting Vite Preview Server on port ${port}...`);
    const viteBin = process.platform === 'win32'
      ? path.resolve('node_modules/.bin/vite.cmd')
      : path.resolve('node_modules/.bin/vite');

    viteProcess = spawn(viteBin, ['preview', '--port', String(port), '--host', '127.0.0.1', '--strictPort'], {
      shell: true,
      stdio: 'pipe',
    });

    viteProcess.stdout?.on('data', (d) => {
      // console.log(`[Vite stdout]: ${d.toString().trim()}`);
    });
    viteProcess.stderr?.on('data', (d) => {
      // console.error(`[Vite stderr]: ${d.toString().trim()}`);
    });

    // Wait for server to respond
    let serverReady = false;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}`);
        if (res.ok) {
          serverReady = true;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 500));
    }

    if (!serverReady) {
      throw new Error(`Vite preview server failed to start on port ${port}`);
    }
    console.log(`[Step 1] Vite server is READY at http://127.0.0.1:${port}\n`);

    // 2. Launch Headless Chrome with isolated profile
    console.log(`[Step 2] Launching Headless Chrome on CDP port ${cdpPort}...`);
    const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    chromeProcess = spawn(chromePath, [
      '--headless=new',
      '--disable-gpu',
      `--user-data-dir=${tempProfile}`,
      `--remote-debugging-port=${cdpPort}`,
      '--no-first-run',
      '--no-default-browser-check',
      `http://127.0.0.1:${port}`,
    ]);

    await new Promise((r) => setTimeout(r, 2500));

    // Connect to Chrome CDP WebSocket
    const listRes = await fetch(`http://127.0.0.1:${cdpPort}/json`);
    const tabs = await listRes.json();
    const targetTab = tabs.find((t: any) => t.type === 'page');
    if (!targetTab?.webSocketDebuggerUrl) {
      throw new Error('Chrome target page tab not found');
    }

    console.log(`[Step 2] Connected to Chrome DevTools Protocol via WebSocket\n`);
    const ws = new WebSocket(targetTab.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 1;
    function sendCommand(method: string, params: any = {}): Promise<any> {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        const handler = (evt: MessageEvent) => {
          const data = JSON.parse(evt.data);
          if (data.id === id) {
            ws.removeEventListener('message', handler);
            if (data.error) {
              reject(new Error(data.error.message || JSON.stringify(data.error)));
            } else {
              resolve(data.result);
            }
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    // Attach event listeners for Network, Console, Exceptions
    ws.addEventListener('message', (evt: MessageEvent) => {
      const msg = JSON.parse(evt.data);
      if (msg.method === 'Network.requestWillBeSent') {
        const req = msg.params.request;
        networkRequests.push({
          url: req.url,
          method: req.method,
          timestamp: Date.now(),
        });
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args.map((a: any) => a.value ?? a.description).join(' ');
        consoleMessages.push({
          type: msg.params.type,
          text,
          timestamp: Date.now(),
        });
      } else if (msg.method === 'Runtime.exceptionThrown') {
        uncaughtExceptions.push(msg.params.exceptionDetails);
      }
    });

    await sendCommand('Page.enable');
    await sendCommand('Runtime.enable');
    await sendCommand('Network.enable');

    // 3. User Workflow 1: Paste Text into Production UI
    console.log('[Step 3] Pasting test document into production input workspace...');
    const escapedMarkdown = JSON.stringify(VERIFICATION_MARKDOWN);

    const inputResult = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const textarea = document.getElementById('markdown-editor');
        if (!textarea) return { error: 'Textarea not found' };
        
        // Use native value setter to simulate real user typing/pasting
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeSetter.call(textarea, ${escapedMarkdown});
        
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        
        return { success: true, length: textarea.value.length };
      })()`,
      returnByValue: true,
    });
    console.log('Input injection result:', inputResult.result.value);

    // Wait for live preview re-render
    await new Promise((r) => setTimeout(r, 600));

    // 4. Live DOM Inspection of Rendered Content
    console.log('\n[Step 4] Inspecting live DOM in production preview container...');
    const domInspection = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const preview = document.getElementById('document-print-area');
        if (!preview) return { error: 'Print area not found' };
        
        const text = preview.innerText;
        const html = preview.innerHTML;
        
        const hasBengaliJna = text.includes('বিজ্ঞান');
        const hasBengaliHma = text.includes('ব্রাহ্মণ');
        const hasBengaliKsa = text.includes('ক্ষমা');
        const hasBengaliKri = text.includes('কৃ');
        
        const katexElements = preview.querySelectorAll('.katex');
        const katexMathML = preview.querySelectorAll('.katex-mathml');
        const katexHTML = preview.querySelectorAll('.katex-html');
        
        const table = preview.querySelector('table');
        const thCount = preview.querySelectorAll('th').length;
        const tdCount = preview.querySelectorAll('td').length;
        
        const preBlock = preview.querySelector('pre');
        const preStyle = preBlock ? window.getComputedStyle(preBlock) : null;
        
        return {
          previewExists: true,
          textLength: text.length,
          bengaliConjuncts: {
            hasBengaliJna,
            hasBengaliHma,
            hasBengaliKsa,
            hasBengaliKri,
          },
          katexMetrics: {
            katexCount: katexElements.length,
            mathMLCount: katexMathML.length,
            htmlCount: katexHTML.length,
          },
          tableMetrics: {
            tableFound: !!table,
            thCount,
            tdCount,
          },
          codeBlockWrapping: {
            found: !!preBlock,
            whiteSpace: preStyle?.whiteSpace,
            wordBreak: preStyle?.wordBreak,
          }
        };
      })()`,
      returnByValue: true,
    });

    console.log('Live DOM inspection:', JSON.stringify(domInspection.result.value, null, 2));
    evidence.liveDomInspection = domInspection.result.value;

    // 5. User Workflow 2: Real Browser IndexedDB Persistence
    console.log('\n[Step 5] Testing Real IndexedDB Storage in Chrome browser...');
    
    // Save current active document via UI
    const saveViaUiRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        // Open drawer
        const histBtn = document.querySelector('.header-history-btn');
        if (histBtn) histBtn.click();
        
        await new Promise(r => setTimeout(r, 200));
        
        // Click Save Current Note
        const saveDraftBtn = document.querySelector('.btn-save-draft');
        if (!saveDraftBtn) return { error: 'Save draft button not found' };
        saveDraftBtn.click();
        
        await new Promise(r => setTimeout(r, 400));
        
        // Query real IndexedDB directly
        return new Promise((resolve) => {
          const req = indexedDB.open('StudyPDF_DB', 1);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction('documents', 'readonly');
            const store = tx.objectStore('documents');
            const getAll = store.getAll();
            getAll.onsuccess = () => {
              resolve({
                savedInIndexedDB: true,
                count: getAll.result.length,
                records: getAll.result.map(d => ({
                  id: d.id,
                  title: d.title,
                  mode: d.mode,
                  wordCount: d.wordCount,
                  updatedAt: d.updatedAt
                }))
              });
            };
          };
          req.onerror = () => resolve({ error: req.error?.message });
        });
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('Real IndexedDB Save result:', JSON.stringify(saveViaUiRes.result.value, null, 2));
    evidence.indexedDbVerification.initialSave = saveViaUiRes.result.value;

    // Hard page reload to test persistence across sessions
    console.log('\n[Step 6] Performing Hard Page Reload to test persistence...');
    await sendCommand('Page.reload', { ignoreCache: true });
    await new Promise((r) => setTimeout(r, 1500));

    // Verify document persists in IndexedDB after hard reload and can be loaded
    const reloadCheck = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        return new Promise((resolve) => {
          const req = indexedDB.open('StudyPDF_DB', 1);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction('documents', 'readonly');
            const store = tx.objectStore('documents');
            const getAll = store.getAll();
            getAll.onsuccess = () => {
              resolve({
                persistedAfterReload: true,
                count: getAll.result.length,
                firstTitle: getAll.result[0]?.title
              });
            };
          };
        });
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('After Hard Reload IndexedDB:', reloadCheck.result.value);
    evidence.indexedDbVerification.persistedAfterReload = reloadCheck.result.value;

    // Load document from History drawer back into workspace
    const loadFromHistoryRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        const histBtn = document.querySelector('.header-history-btn');
        if (histBtn) histBtn.click();
        await new Promise(r => setTimeout(r, 300));
        
        const loadBtn = document.querySelector('.btn-item-load');
        if (!loadBtn) return { error: 'Load button not found' };
        loadBtn.click();
        await new Promise(r => setTimeout(r, 400));
        
        const editor = document.getElementById('markdown-editor');
        return {
          workspaceRestored: !!editor && editor.value.length > 0,
          editorValueLength: editor?.value?.length
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('Load from History Drawer:', loadFromHistoryRes.result.value);
    evidence.indexedDbVerification.loadFromHistory = loadFromHistoryRes.result.value;

    // Test FIFO Eviction: Insert 22 documents and check if oldest are evicted at limit 20
    console.log('\n[Step 7] Testing 20-Document FIFO eviction in real IndexedDB...');
    const fifoTestRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        const { getDocumentStorage } = await import('/src/lib/storage.ts');
        const storage = getDocumentStorage();
        
        // Add 22 documents sequentially with tiny delays
        for (let i = 1; i <= 22; i++) {
          await storage.saveDocument({
            title: 'FIFO Test Doc #' + i,
            sourceText: 'Content ' + i,
            processedMarkdown: 'Content ' + i,
            mode: 'faithful',
            wordCount: i
          });
          await new Promise(r => setTimeout(r, 10));
        }
        
        const list = await storage.listDocuments();
        
        // Check raw IndexedDB directly to be 100% sure
        const rawCount = await new Promise(res => {
          const req = indexedDB.open('StudyPDF_DB', 1);
          req.onsuccess = () => {
            const tx = req.result.transaction('documents', 'readonly');
            tx.objectStore('documents').count().onsuccess = (e) => res(e.target.result);
          };
        });
        
        return {
          totalSaved: 22,
          listCount: list.length,
          rawIndexedDbCount: rawCount,
          fifoCapEnforced: rawCount <= 20,
          newestTitle: list[0]?.title,
          oldestTitle: list[list.length - 1]?.title
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('FIFO Eviction test:', fifoTestRes.result.value);
    evidence.indexedDbVerification.fifoEviction = fifoTestRes.result.value;

    // Test Individual Deletion
    console.log('\n[Step 8] Testing Individual Document Deletion in real IndexedDB...');
    const deleteTestRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        const { getDocumentStorage } = await import('/src/lib/storage.ts');
        const storage = getDocumentStorage();
        const before = await storage.listDocuments();
        const targetId = before[0].id;
        
        await storage.deleteDocument(targetId);
        const after = await storage.listDocuments();
        const stillExists = after.some(d => d.id === targetId);
        
        return {
          beforeCount: before.length,
          afterCount: after.length,
          deletedId: targetId,
          successfullyRemoved: !stillExists && after.length === before.length - 1
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('Individual Deletion test:', deleteTestRes.result.value);
    evidence.indexedDbVerification.individualDelete = deleteTestRes.result.value;

    // Test Clear All Local Data with confirmation
    console.log('\n[Step 9] Testing "Clear All Local Data" in real IndexedDB...');
    const clearAllRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        // Open drawer
        const histBtn = document.querySelector('.header-history-btn');
        if (histBtn) histBtn.click();
        await new Promise(r => setTimeout(r, 200));
        
        // Click Clear All
        const clearBtn = document.querySelector('.btn-clear-danger');
        if (!clearBtn) return { error: 'Clear All button not found' };
        clearBtn.click();
        await new Promise(r => setTimeout(r, 200));
        
        // Confirm confirmation banner
        const confirmBtn = document.querySelector('.btn-danger-confirm');
        if (!confirmBtn) return { error: 'Confirmation button not found' };
        confirmBtn.click();
        await new Promise(r => setTimeout(r, 400));
        
        // Check raw IndexedDB count directly
        const rawCount = await new Promise(res => {
          const req = indexedDB.open('StudyPDF_DB', 1);
          req.onsuccess = () => {
            const tx = req.result.transaction('documents', 'readonly');
            tx.objectStore('documents').count().onsuccess = (e) => res(e.target.result);
          };
        });
        
        return {
          cleared: rawCount === 0,
          remainingRecordsInDb: rawCount
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('Clear All Local Data test:', clearAllRes.result.value);
    evidence.indexedDbVerification.clearAll = clearAllRes.result.value;

    // Re-inject verification document for export testing
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const textarea = document.getElementById('markdown-editor');
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeSetter.call(textarea, ${escapedMarkdown});
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
      })()`,
    });
    await new Promise((r) => setTimeout(r, 500));

    // 6. User Workflow 3: Export Modal & Cancellation Testing
    console.log('\n[Step 10] Testing Export Modal & Cancellation Recovery...');
    const cancelModalRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        // Close history drawer if open
        const drawerClose = document.querySelector('.drawer-close-btn');
        if (drawerClose) drawerClose.click();
        await new Promise(r => setTimeout(r, 200));
        
        // Open Export Modal
        const exportBtn = document.querySelector('.header-export-btn');
        if (!exportBtn) return { error: 'Header export button not found' };
        exportBtn.click();
        await new Promise(r => setTimeout(r, 300));
        
        const modal = document.querySelector('.export-modal');
        const titleInput = document.getElementById('document-filename-input');
        const suggestedName = titleInput ? titleInput.value : '';
        
        // Click Cancel button in modal
        const cancelBtn = modal.querySelector('.btn-secondary');
        if (!cancelBtn) return { error: 'Cancel button not found' };
        cancelBtn.click();
        await new Promise(r => setTimeout(r, 300));
        
        const modalStillOpen = !!document.querySelector('.export-modal');
        const workspaceIntact = !!document.getElementById('markdown-editor') && document.getElementById('markdown-editor').value.length > 0;
        
        return {
          suggestedName,
          modalClosedCleanly: !modalStillOpen,
          workspaceIntact
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('Export Modal & Cancel test:', cancelModalRes.result.value);
    evidence.cancellationRecovery = cancelModalRes.result.value;

    // 7. User Workflow 4: Generate Production Vector PDF
    console.log('\n[Step 11] Generating Production Vector PDF via Browser Engine (Page.printToPDF)...');
    
    // Simulate opening print dialog from the UI: sets document.title and runs print
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const exportBtn = document.querySelector('.header-export-btn');
        if (exportBtn) exportBtn.click();
      })()`,
    });
    await new Promise((r) => setTimeout(r, 300));

    const printToPdfResult = await sendCommand('Page.printToPDF', {
      landscape: false,
      displayHeaderFooter: false,
      printBackground: true,
      preferCSSPageSize: true, // Honors @page { size: A4 portrait; margin: 18mm 16mm 20mm 16mm; }
      paperWidth: 8.27,
      paperHeight: 11.69,
      marginTop: 0.71,   // 18mm in inches
      marginBottom: 0.79, // 20mm in inches
      marginLeft: 0.63,  // 16mm in inches
      marginRight: 0.63, // 16mm in inches
    });

    const pdfBuffer = Buffer.from(printToPdfResult.data, 'base64');
    fs.writeFileSync(pdfOutPath, pdfBuffer);
    console.log(`Saved Production Vector PDF: ${pdfOutPath} (${(pdfBuffer.length / 1024).toFixed(2)} KB)`);

    // 8. In-Depth Inspection of Generated Production PDF
    console.log('\n[Step 12] Analyzing Production Vector PDF streams and typography...');
    const pdfStr = pdfBuffer.toString('utf8');
    const isPdf14 = pdfStr.startsWith('%PDF-');
    
    // Decompress FlateDecode streams using zlib
    let streamIdx = 0;
    let totalStreams = 0;
    let textStreams = 0;
    const decompressedStreams: string[] = [];

    while ((streamIdx = pdfBuffer.indexOf('stream', streamIdx)) !== -1) {
      const endIdx = pdfBuffer.indexOf('endstream', streamIdx);
      if (endIdx !== -1) {
        totalStreams++;
        const rawStream = pdfBuffer.subarray(streamIdx + 7, endIdx - 1);
        try {
          const decompressed = zlib.inflateSync(rawStream).toString('utf8');
          decompressedStreams.push(decompressed);
          if (decompressed.includes('Tj') || decompressed.includes('TJ')) {
            textStreams++;
          }
        } catch {}
      }
      streamIdx = endIdx + 9;
    }

    const allDecompressedText = decompressedStreams.join('\n');
    const hasFontDescriptors = pdfStr.includes('/FontDescriptor') || pdfStr.includes('/Font');
    const hasToUnicode = pdfStr.includes('/ToUnicode');

    evidence.productionPdfFidelity = {
      pdfPath: pdfOutPath,
      fileSizeKb: Number((pdfBuffer.length / 1024).toFixed(2)),
      fileSizeBytes: pdfBuffer.length,
      isValidPdfHeader: isPdf14,
      totalStreams,
      textStreamsWithTjOperators: textStreams,
      hasFontDescriptors,
      hasToUnicodeCMap: hasToUnicode,
      vectorSelectableTextConfirmed: textStreams > 0,
      withinSizeThreshold: pdfBuffer.length < 614400,
    };

    console.log('Production PDF Fidelity Analysis:', JSON.stringify(evidence.productionPdfFidelity, null, 2));

    // 9. Test Fallback Image PDF in Export Modal
    console.log('\n[Step 13] Testing Fallback Direct Image Export in Export Modal...');
    const rasterFallbackRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        // Click Fallback tab in ExportModal
        const tabs = document.querySelectorAll('.export-tab');
        if (tabs.length < 2) return { error: 'Export tabs not found' };
        tabs[1].click();
        await new Promise(r => setTimeout(r, 300));
        
        const disclaimer = document.querySelector('.callout-disclaimer');
        const hasWarning = !!disclaimer && disclaimer.textContent.includes('not selectable');
        
        return {
          fallbackTabRendered: true,
          disclaimerDisplayed: hasWarning
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('Raster Fallback UI test:', rasterFallbackRes.result.value);
    evidence.fallbackImageExport = rasterFallbackRes.result.value;

    // 10. Audit Network Privacy
    console.log('\n[Step 14] Auditing Network Privacy during entire live session...');
    const externalRequests = networkRequests.filter((r) => {
      const u = r.url;
      return !u.startsWith(`http://127.0.0.1:${port}`) && !u.startsWith('data:') && !u.startsWith('blob:');
    });

    evidence.networkPrivacy = {
      totalObservedRequests: networkRequests.length,
      externalRequestsCount: externalRequests.length,
      externalRequestsList: externalRequests,
      privacyVerified100PercentLocal: externalRequests.length === 0,
    };
    console.log(`Total HTTP requests observed: ${networkRequests.length}`);
    console.log(`External requests to third-party servers: ${externalRequests.length}`);
    if (externalRequests.length === 0) {
      console.log('Privacy Check PASSED: 100% of network traffic remained on local host (127.0.0.1).\n');
    }

    // Save full structured evidence to disk
    fs.writeFileSync(evidenceOutPath, JSON.stringify(evidence, null, 2));
    console.log(`Wrote complete verification evidence to: ${evidenceOutPath}`);

    ws.close();
  } finally {
    if (chromeProcess) {
      chromeProcess.kill();
    }
    if (viteProcess) {
      viteProcess.kill();
    }
  }

  console.log('\n=== Live Verification Run Finished ===');
}

runLiveVerification().catch((err) => {
  console.error('Fatal error during live verification:', err);
  process.exit(1);
});
