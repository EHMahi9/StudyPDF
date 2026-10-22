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
import { SAMPLE_CHATGPT_RESPONSE } from './lib/sample';
import { InputWorkspace } from './components/InputWorkspace';
import { MarkdownPreview } from './components/MarkdownPreview';
import { ExportModal } from './components/ExportModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { AboutModal } from './components/AboutModal';
import BrandMark from './components/BrandMark';
import {
  ChevronRightIcon,
  DownloadIcon,
  EditorIcon,
  ExternalLinkIcon,
  EyeIcon,
  InfoIcon,
  LibraryIcon,
  LockIcon,
  MoonIcon,
  SplitIcon,
  SunIcon,
} from './components/Icons';

type ExportMode = 'faithful' | 'notes';
type ViewMode = 'split' | 'editor' | 'preview';
type EditorTab = 'source' | 'review';
type Theme = 'light' | 'dark';

const CREATOR = {
  name: 'Ebnul Hasan Mahi',
  portfolio: 'https://www.ebnulhasanmahi.me/',
  github: 'https://github.com/EHMahi9',
  linkedin: 'https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395/',
};

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const current = document.documentElement.getAttribute('data-theme');
    if (current === 'light' || current === 'dark') return current;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function App() {
  const [selectedMode, setSelectedMode] = useState<ExportMode>('faithful');
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [rawText, setRawText] = useState<string>('');
  const [autoNormalize, setAutoNormalize] = useState<boolean>(true);

  // Editable Review state for Study Notes mode
  const [customNotesMarkdown, setCustomNotesMarkdown] = useState<string | null>(null);
  const [activeEditorTab, setActiveEditorTab] = useState<EditorTab>('source');

  // Modal and drawer states
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState<boolean>(false);
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);
  const [documents, setDocuments] = useState<StudyDocumentHeader[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [includeColophon, setIncludeColophon] = useState<boolean>(false);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  const storage = useMemo(() => getDocumentStorage(), []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem('studypdf-theme', theme);
    } catch {
      // Theme still applies for this session when storage is unavailable.
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    themeMeta?.setAttribute('content', theme === 'dark' ? '#0c1210' : '#f3f1ea');
  }, [theme]);

  useEffect(() => {
    if (!isAboutOpen && !isExportModalOpen && !isHistoryDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isExportModalOpen) setIsExportModalOpen(false);
      else if (isHistoryDrawerOpen) setIsHistoryDrawerOpen(false);
      else if (isAboutOpen) setIsAboutOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAboutOpen, isExportModalOpen, isHistoryDrawerOpen]);

  // Keep the workspace still while a modal or drawer is open.
  useEffect(() => {
    if (!isAboutOpen && !isExportModalOpen && !isHistoryDrawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isAboutOpen, isExportModalOpen, isHistoryDrawerOpen]);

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

  // Document title derived from content
  const documentTitle = useMemo(() => {
    return extractDocumentTitle(activePreviewMarkdown);
  }, [activePreviewMarkdown]);

  const displayTitle = documentTitle || 'Untitled study document';
  const hasInput = rawText.trim().length > 0;
  const isNotesCustomEdited = customNotesMarkdown !== null;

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

  const handleLoadSample = () => {
    setRawText(SAMPLE_CHATGPT_RESPONSE);
    setSelectedMode('faithful');
    setCustomNotesMarkdown(null);
    setActiveEditorTab('source');
    setActiveDocId(null);
  };

  const openExport = () => {
    if (!hasInput) return;
    setIsExportModalOpen(true);
  };

  // Save current active document to history
  const handleSaveToHistory = async () => {
    if (!rawText.trim()) return;

    const words = activePreviewMarkdown.trim().split(/\s+/).filter(Boolean).length;
    const saved = await storage.saveDocument({
      id: activeDocId || undefined,
      title: documentTitle || 'Untitled study document',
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

  // Clear all documents from history
  const handleClearAllDocuments = async () => {
    await storage.clearAllDocuments();
    setActiveDocId(null);
    await refreshDocuments();
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-lockup" aria-label="StudyPDF — academic workspace">
            <BrandMark size={38} />
            <div className="brand-copy">
              <span className="brand-name">StudyPDF</span>
              <span className="brand-subtitle">Academic workspace</span>
            </div>
          </div>

          <div className="topbar-context">
            <span className="privacy-indicator">
              <span className="privacy-dot" aria-hidden="true" />
              On-device session
            </span>
            <span className="context-divider" aria-hidden="true" />
            <span className="context-caption">Nothing is uploaded</span>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-button"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <MoonIcon size={17} /> : <SunIcon size={17} />}
            </button>

            <button
              type="button"
              className="topbar-quiet"
              onClick={() => setIsAboutOpen(true)}
              aria-label="About StudyPDF"
              title="About StudyPDF"
            >
              <InfoIcon size={16} />
              <span>About</span>
            </button>

            <button
              type="button"
              className="topbar-quiet"
              onClick={() => setIsHistoryDrawerOpen(true)}
              aria-label="Open saved study documents"
              title="Open saved study documents"
            >
              <LibraryIcon size={16} />
              <span>Library</span>
              {documents.length > 0 && <span className="badge-count">{documents.length}</span>}
            </button>

            <button
              type="button"
              className="topbar-export"
              onClick={openExport}
              disabled={!hasInput}
              title={hasInput ? 'Export as PDF' : 'Add a source document to export'}
            >
              <DownloadIcon size={16} />
              <span>Export PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="workspace-bar">
          <div className="document-identity">
            <span className="workspace-overline">
              Workspace <ChevronRightIcon size={11} /> Draft
            </span>
            <h1 className="document-title" title={displayTitle}>
              {displayTitle}
            </h1>
          </div>

          <div className="mode-switcher" role="tablist" aria-label="Export Mode Selection">
            <button
              type="button"
              role="tab"
              aria-selected={selectedMode === 'faithful'}
              className={`mode-tab ${selectedMode === 'faithful' ? 'active' : ''}`}
              onClick={() => handleSelectMode('faithful')}
              title="Preserve exact source wording and structure verbatim"
            >
              <span className="mode-index">Mode 1</span>
              <span className="mode-copy">
                <span className="mode-name">Faithful PDF</span>
                <span className="mode-description">Preserve every word</span>
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedMode === 'notes'}
              className={`mode-tab ${selectedMode === 'notes' ? 'active' : ''}`}
              onClick={() => handleSelectMode('notes')}
              title="Reorganize into takeaways, glossary, checklists, and preserved source"
            >
              <span className="mode-index">Mode 2</span>
              <span className="mode-copy">
                <span className="mode-name">Study Notes</span>
                <span className="mode-description">Shape for revision</span>
              </span>
            </button>
          </div>

          <div className="view-controls">
            <span className="control-label">View</span>
            <div className="view-selector-group" role="group" aria-label="Workspace View Layout">
              <button
                type="button"
                className={`view-btn ${viewMode === 'split' ? 'active' : ''}`}
                onClick={() => setViewMode('split')}
                aria-label="Split view"
                title="Split view (editor and preview)"
              >
                <SplitIcon size={15} />
                <span>Split</span>
              </button>
              <button
                type="button"
                className={`view-btn ${viewMode === 'editor' ? 'active' : ''}`}
                onClick={() => setViewMode('editor')}
                aria-label="Editor only"
                title="Editor only"
              >
                <EditorIcon size={15} />
                <span>Editor</span>
              </button>
              <button
                type="button"
                className={`view-btn ${viewMode === 'preview' ? 'active' : ''}`}
                onClick={() => setViewMode('preview')}
                aria-label="Preview only"
                title="Preview only"
              >
                <EyeIcon size={15} />
                <span>Preview</span>
              </button>
            </div>
          </div>
        </div>

        <div className={`workspace-grid view-${viewMode}`}>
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
                onLoadSample={handleLoadSample}
                includeColophon={includeColophon}
              />
            </section>
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="footer-byline">
          <span className="maker-mark" aria-hidden="true">
            EH
          </span>
          <span className="footer-credit">
            Developed by{' '}
            <a href={CREATOR.portfolio} target="_blank" rel="noopener noreferrer" title="Portfolio">
              {CREATOR.name}
            </a>
          </span>
          <span className="footer-divider" aria-hidden="true" />
          <nav className="footer-links" aria-label="Creator links">
            <a href={CREATOR.portfolio} target="_blank" rel="noopener noreferrer" title="Portfolio">
              Portfolio <ExternalLinkIcon size={11} />
            </a>
            <a href={CREATOR.github} target="_blank" rel="noopener noreferrer" title="GitHub">
              GitHub <ExternalLinkIcon size={11} />
            </a>
            <a href={CREATOR.linkedin} target="_blank" rel="noopener noreferrer" title="LinkedIn — provisional placeholder">
              LinkedIn <ExternalLinkIcon size={11} />
            </a>
          </nav>
        </div>

        <div className="footer-meta">
          <span className="local-note">
            <LockIcon size={12} />
            Local-first. Nothing leaves this device.
          </span>
          <span className="proposed-label" title="Exploratory visual direction awaiting approval">
            Brand study · PROPOSED — UNAPPROVED
          </span>
        </div>
      </footer>

      {isExportModalOpen && (
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          documentTitle={documentTitle}
          selectedMode={selectedMode}
          onSaveToHistory={handleSaveToHistory}
          includeColophon={includeColophon}
          onIncludeColophonChange={setIncludeColophon}
        />
      )}

      {isHistoryDrawerOpen && (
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
      )}

      {isAboutOpen && <AboutModal onClose={() => setIsAboutOpen(false)} />}
    </div>
  );
}

export default App;
