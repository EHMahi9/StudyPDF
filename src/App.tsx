import { useState, useMemo, useEffect, useCallback } from 'react';
import './App.css';
import { normalizeCopiedText } from './lib/normalizer';
import { parseMarkdownToHtml } from './lib/markdown';
import { transformToStudyNotesMarkdown, extractStudyNotes } from './lib/studyNotes';
import {
  getDocumentStorage,
  extractDocumentTitle,
  type StudyDocumentHeader,
} from './lib/storage';
import { InputWorkspace } from './components/InputWorkspace';
import { MarkdownPreview } from './components/MarkdownPreview';
import { ExportModal } from './components/ExportModal';
import { HistoryDrawer } from './components/HistoryDrawer';

type ExportMode = 'faithful' | 'notes';
type ViewMode = 'split' | 'editor' | 'preview';
type EditorTab = 'source' | 'review';

function App() {
  const [selectedMode, setSelectedMode] = useState<ExportMode>('faithful');
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [rawText, setRawText] = useState<string>('');
  const [autoNormalize, setAutoNormalize] = useState<boolean>(true);

  // Editable Review state for Study Notes mode
  const [customNotesMarkdown, setCustomNotesMarkdown] = useState<string | null>(null);
  const [activeEditorTab, setActiveEditorTab] = useState<EditorTab>('source');

  // Modal and Drawer states
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState<boolean>(false);
  const [documents, setDocuments] = useState<StudyDocumentHeader[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);

  const storage = useMemo(() => getDocumentStorage(), []);

  // Refresh saved documents list
  const refreshDocuments = useCallback(async () => {
    try {
      const list = await storage.listDocuments();
      setDocuments(list);
    } catch (e) {
      console.warn('Failed to list documents from storage:', e);
    }
  }, [storage]);

  useEffect(() => {
    let mounted = true;
    storage.listDocuments().then((list) => {
      if (mounted) {
        setDocuments(list);
      }
    }).catch((e) => {
      console.warn('Failed to list documents from storage:', e);
    });

    return () => {
      mounted = false;
    };
  }, [storage]);

  // 1. Normalize text conservatively
  const normalizationResult = useMemo(() => {
    return normalizeCopiedText(rawText, {
      stripCopyArtifacts: autoNormalize,
      stripModelHeaders: autoNormalize,
      normalizeWhitespace: true,
    });
  }, [rawText, autoNormalize]);

  // 2. Generate deterministic Study Notes structure & markdown
  const studyNotesStats = useMemo(() => {
    return extractStudyNotes(normalizationResult.text).stats;
  }, [normalizationResult.text]);

  const generatedNotesMarkdown = useMemo(() => {
    return transformToStudyNotesMarkdown(normalizationResult.text);
  }, [normalizationResult.text]);

  // Active notes markdown: custom edits take precedence if modified
  const activeNotesMarkdown = customNotesMarkdown ?? generatedNotesMarkdown;

  // Determine active markdown for preview based on selected mode
  const activePreviewMarkdown = useMemo(() => {
    if (selectedMode === 'faithful') {
      return normalizationResult.text;
    }
    return activeNotesMarkdown;
  }, [selectedMode, normalizationResult.text, activeNotesMarkdown]);

  // 3. Parse active Markdown & KaTeX to sanitized HTML
  const sanitizedHtml = useMemo(() => {
    return parseMarkdownToHtml(activePreviewMarkdown);
  }, [activePreviewMarkdown]);

  // Document Title derived from content
  const documentTitle = useMemo(() => {
    return extractDocumentTitle(activePreviewMarkdown);
  }, [activePreviewMarkdown]);

  // Handle switching modes
  const handleSelectMode = (mode: ExportMode) => {
    setSelectedMode(mode);
    if (mode === 'notes' && rawText.trim().length > 0) {
      setActiveEditorTab('review');
    } else {
      setActiveEditorTab('source');
    }
  };

  const handleNotesTextChange = (newText: string) => {
    setCustomNotesMarkdown(newText);
  };

  const handleResetNotes = () => {
    setCustomNotesMarkdown(null);
  };

  const handleRawTextChange = (text: string) => {
    setRawText(text);
    if (!text.trim()) {
      setCustomNotesMarkdown(null);
      setActiveDocId(null);
    }
  };

  // Save current active document to history
  const handleSaveToHistory = async () => {
    if (!rawText.trim()) return;

    const words = activePreviewMarkdown.trim().split(/\s+/).filter(Boolean).length;
    const saved = await storage.saveDocument({
      id: activeDocId || undefined,
      title: documentTitle,
      sourceText: rawText,
      processedMarkdown: activePreviewMarkdown,
      mode: selectedMode === 'faithful' ? 'faithful' : 'study-notes',
      wordCount: words,
    });

    setActiveDocId(saved.id);
    await refreshDocuments();
  };

  // Load a document from history into workspace
  const handleLoadDocument = async (id: string) => {
    const doc = await storage.getDocument(id);
    if (!doc) return;

    setRawText(doc.sourceText);
    setSelectedMode(doc.mode === 'faithful' ? 'faithful' : 'notes');

    if (doc.mode === 'study-notes' && doc.processedMarkdown !== doc.sourceText) {
      setCustomNotesMarkdown(doc.processedMarkdown);
      setActiveEditorTab('review');
    } else {
      setCustomNotesMarkdown(null);
      setActiveEditorTab('source');
    }

    setActiveDocId(doc.id);
    setIsHistoryDrawerOpen(false);
  };

  // Delete individual document
  const handleDeleteDocument = async (id: string) => {
    await storage.deleteDocument(id);
    if (activeDocId === id) {
      setActiveDocId(null);
    }
    await refreshDocuments();
  };

  // Clear all documents from history (REQ-STO-05)
  const handleClearAllDocuments = async () => {
    await storage.clearAllDocuments();
    setActiveDocId(null);
    await refreshDocuments();
  };

  const hasInput = rawText.trim().length > 0;
  const isNotesCustomEdited = customNotesMarkdown !== null;

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-brand">
          <div className="logo-badge" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </div>
          <div>
            <h1 className="brand-title">StudyPDF</h1>
            <p className="brand-tagline">Transform Copied ChatGPT Responses into Academic PDFs</p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="header-history-btn"
            onClick={() => setIsHistoryDrawerOpen(true)}
            title="Open saved study documents"
          >
            📂 Saved Notes <span className="badge-count">{documents.length}</span>
          </button>

          {hasInput && (
            <button
              type="button"
              className="header-export-btn"
              onClick={() => setIsExportModalOpen(true)}
              title="Export as PDF"
            >
              📥 Export PDF
            </button>
          )}

          <span className="phase-badge">Phase 3: Vector PDF &amp; Storage</span>
        </div>
      </header>

      {/* Mode & Workspace Control Bar */}
      <div className="control-bar">
        <div className="mode-selector-group" role="tablist" aria-label="Export Mode Selection">
          <button
            type="button"
            role="tab"
            aria-selected={selectedMode === 'faithful'}
            className={`mode-tab ${selectedMode === 'faithful' ? 'active' : ''}`}
            onClick={() => handleSelectMode('faithful')}
            title="Preserve exact source wording and structure verbatim"
          >
            <span className="tab-pill">Mode 1</span>
            <span>Faithful PDF</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={selectedMode === 'notes'}
            className={`mode-tab ${selectedMode === 'notes' ? 'active' : ''}`}
            onClick={() => handleSelectMode('notes')}
            title="Reorganize into executive takeaways, glossary, checklists, and preserved source"
          >
            <span className="tab-pill">Mode 2</span>
            <span>Study Notes</span>
          </button>
        </div>

        <div className="view-selector-group" role="group" aria-label="Workspace View Layout">
          <button
            type="button"
            className={`view-btn ${viewMode === 'split' ? 'active' : ''}`}
            onClick={() => setViewMode('split')}
            title="Split view (Editor and Preview side-by-side)"
          >
            ◫ Split
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === 'editor' ? 'active' : ''}`}
            onClick={() => setViewMode('editor')}
            title="Editor only"
          >
            ✎ Editor
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === 'preview' ? 'active' : ''}`}
            onClick={() => setViewMode('preview')}
            title="Preview only"
          >
            👁 Preview
          </button>
        </div>
      </div>

      {/* Main Dual Workspace */}
      <main className={`workspace-grid view-${viewMode}`}>
        {(viewMode === 'split' || viewMode === 'editor') && (
          <section className="workspace-pane editor-pane" aria-label="Input Workspace">
            <InputWorkspace
              rawText={rawText}
              onTextChange={handleRawTextChange}
              normalizationResult={normalizationResult}
              autoNormalize={autoNormalize}
              onToggleNormalize={setAutoNormalize}
              selectedMode={selectedMode}
              notesText={activeNotesMarkdown}
              onNotesTextChange={handleNotesTextChange}
              isNotesCustomEdited={isNotesCustomEdited}
              onResetNotes={handleResetNotes}
              activeEditorTab={activeEditorTab}
              onSelectEditorTab={setActiveEditorTab}
              notesStats={studyNotesStats}
            />
          </section>
        )}

        {(viewMode === 'split' || viewMode === 'preview') && (
          <section className="workspace-pane preview-pane" aria-label="Live Preview">
            <MarkdownPreview
              htmlContent={sanitizedHtml}
              hasInput={hasInput}
              selectedMode={selectedMode}
              isNotesCustomEdited={isNotesCustomEdited}
              onOpenExport={() => setIsExportModalOpen(true)}
            />
          </section>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-content">
          <p>
            StudyPDF &bull; 100% Client-Side Processing &bull; Zero Backend &bull; No External AI APIs &bull; Privacy-Guaranteed
          </p>
          <p className="footer-subtext">
            CommonMark &bull; GFM Tables &bull; Code Blocks &bull; KaTeX ($E=mc^2$) &bull; বাংলা হরফ বিন্যাস &bull; IndexedDB Local History
          </p>
        </div>
      </footer>

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        documentTitle={documentTitle}
        selectedMode={selectedMode}
        onSaveToHistory={handleSaveToHistory}
      />

      {/* History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
        documents={documents}
        onLoadDocument={handleLoadDocument}
        onDeleteDocument={handleDeleteDocument}
        onClearAll={handleClearAllDocuments}
        onSaveCurrentDraft={handleSaveToHistory}
        hasCurrentDraft={hasInput}
      />
    </div>
  );
}

export default App;
