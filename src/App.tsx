import { useState, useMemo, useEffect, useCallback } from 'react';
import './App.css';
import { normalizeCopiedText } from './lib/normalizer';
import { parseMarkdownToHtml } from './lib/markdown';
import {
  transformToStudyNotesMarkdown,
  transformToCleanDocumentMarkdown,
  transformToExamRevisionMarkdown,
  extractStudyNotes,
} from './lib/studyNotes';
import {
  getDocumentStorage,
  extractDocumentTitle,
  normalizeTag,
  type StudyDocumentHeader,
  type StudyCollection,
} from './lib/storage';
import { SAMPLE_CHATGPT_RESPONSE } from './lib/sample';
import { InputWorkspace, type FormatPreset } from './components/InputWorkspace';
import { MarkdownPreview } from './components/MarkdownPreview';
import { ExportModal } from './components/ExportModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { AboutModal } from './components/AboutModal';
import { SettingsModal } from './components/SettingsModal';
import { DesktopSidebar, type DesktopNavSection } from './components/DesktopSidebar';
import { DocumentQueue } from './components/DocumentQueue';
import { CollectionsView } from './components/CollectionsView';
import { TagsView } from './components/TagsView';
import { TrashView } from './components/TrashView';
import { MobileTabBar, type MobileTabId } from './components/MobileTabBar';
import { MobileLibraryView } from './components/MobileLibraryView';
import { MobileCollectionsView } from './components/MobileCollectionsView';
import { MobileTagsView } from './components/MobileTagsView';
import { MobileSettingsView } from './components/MobileSettingsView';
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

type ExportMode = FormatPreset;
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

  // Editable Review state for Study Notes and Exam Revision modes
  const [customNotesMarkdown, setCustomNotesMarkdown] = useState<string | null>(null);
  const [customExamRevisionMarkdown, setCustomExamRevisionMarkdown] = useState<string | null>(null);
  const [activeEditorTab, setActiveEditorTab] = useState<EditorTab>('source');

  // Modal and drawer states
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState<boolean>(false);
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [documents, setDocuments] = useState<StudyDocumentHeader[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [includeColophon, setIncludeColophon] = useState<boolean>(false);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  // Desktop Three-Pane Workstation state (Screen F & Milestone 5)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isQueueCollapsed, setIsQueueCollapsed] = useState<boolean>(false);
  const [desktopNav, setDesktopNav] = useState<DesktopNavSection>('library');

  // Milestone 5: Collections, Tags & Trash state
  const [collections, setCollections] = useState<StudyCollection[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [trashedDocs, setTrashedDocs] = useState<StudyDocumentHeader[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Active document metadata assignment
  const [activeDocCollectionId, setActiveDocCollectionId] = useState<string | null>(null);
  const [activeDocTags, setActiveDocTags] = useState<string[]>([]);

  // Mobile 5-Tab Navigation & Trash overlay state
  const [mobileTab, setMobileTab] = useState<MobileTabId>('capture');
  const [isMobileTrashOpen, setIsMobileTrashOpen] = useState<boolean>(false);

  // Desktop workstation shortcut: Ctrl+\ / Cmd+\ to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      const isModifier = event.ctrlKey || event.metaKey;
      const isBackslash = event.key === '\\' || event.code === 'Backslash';

      if (isModifier && isBackslash) {
        const target = event.target as HTMLElement | null;
        if (target) {
          const tagName = target.tagName ? target.tagName.toLowerCase() : '';
          const isEditable =
            tagName === 'input' ||
            tagName === 'textarea' ||
            tagName === 'select' ||
            target.isContentEditable ||
            target.getAttribute('contenteditable') === 'true';

          if (isEditable) return;
        }

        event.preventDefault();
        setIsSidebarCollapsed((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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
    themeMeta?.setAttribute('content', theme === 'dark' ? '#0b1020' : '#f8fafc');
  }, [theme]);

  useEffect(() => {
    if (!isAboutOpen && !isExportModalOpen && !isHistoryDrawerOpen && !isSettingsModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isExportModalOpen) setIsExportModalOpen(false);
      else if (isHistoryDrawerOpen) setIsHistoryDrawerOpen(false);
      else if (isAboutOpen) setIsAboutOpen(false);
      else if (isSettingsModalOpen) setIsSettingsModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAboutOpen, isExportModalOpen, isHistoryDrawerOpen, isSettingsModalOpen]);

  // Keep the workspace still while a modal or drawer is open.
  useEffect(() => {
    if (!isAboutOpen && !isExportModalOpen && !isHistoryDrawerOpen && !isSettingsModalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isAboutOpen, isExportModalOpen, isHistoryDrawerOpen, isSettingsModalOpen]);

  // Refresh saved documents, collections, tags, and trash
  const refreshDocuments = useCallback(async () => {
    try {
      const [list, cols, tList, trashList] = await Promise.all([
        storage.listDocuments(),
        storage.listCollections(),
        storage.listTags(),
        storage.listDocuments({ trashOnly: true }),
      ]);
      setDocuments(list);
      setCollections(cols);
      setTags(tList);
      setTrashedDocs(trashList);
    } catch (e) {
      console.warn('Failed to refresh data from storage:', e);
    }
  }, [storage]);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      storage.listDocuments(),
      storage.listCollections(),
      storage.listTags(),
      storage.listDocuments({ trashOnly: true }),
    ])
      .then(([list, cols, tList, trashList]) => {
        if (mounted) {
          setDocuments(list);
          setCollections(cols);
          setTags(tList);
          setTrashedDocs(trashList);
        }
      })
      .catch((e) => {
        console.warn('Failed to load initial data from storage:', e);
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

  // 2. Generate deterministic Study Notes & Exam Revision structures & markdowns
  const studyNotesStats = useMemo(() => {
    return extractStudyNotes(normalizationResult.text).stats;
  }, [normalizationResult.text]);

  const generatedNotesMarkdown = useMemo(() => {
    return transformToStudyNotesMarkdown(normalizationResult.text);
  }, [normalizationResult.text]);

  const generatedExamRevisionMarkdown = useMemo(() => {
    return transformToExamRevisionMarkdown(normalizationResult.text);
  }, [normalizationResult.text]);

  // Active notes markdown: custom edits take precedence if modified
  const activeNotesMarkdown = customNotesMarkdown ?? generatedNotesMarkdown;
  const activeExamRevisionMarkdown = customExamRevisionMarkdown ?? generatedExamRevisionMarkdown;

  const activeNotesForMode =
    selectedMode === 'exam-revision' ? activeExamRevisionMarkdown : activeNotesMarkdown;

  const isNotesCustomEdited =
    selectedMode === 'exam-revision'
      ? customExamRevisionMarkdown !== null
      : customNotesMarkdown !== null;

  // Determine active markdown for preview based on selected mode
  const activePreviewMarkdown = useMemo(() => {
    if (selectedMode === 'faithful') {
      return normalizationResult.text;
    }
    if (selectedMode === 'clean-doc') {
      return transformToCleanDocumentMarkdown(normalizationResult.text);
    }
    if (selectedMode === 'notes') {
      return activeNotesMarkdown;
    }
    if (selectedMode === 'exam-revision') {
      return activeExamRevisionMarkdown;
    }
    return normalizationResult.text;
  }, [selectedMode, normalizationResult.text, activeNotesMarkdown, activeExamRevisionMarkdown]);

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

  const handleSelectMode = (mode: ExportMode) => {
    setSelectedMode(mode);
    if ((mode === 'notes' || mode === 'exam-revision') && rawText.trim().length > 0) {
      setActiveEditorTab('review');
    } else {
      setActiveEditorTab('source');
    }
  };

  const handleNotesTextChange = (newText: string) => {
    if (selectedMode === 'exam-revision') {
      setCustomExamRevisionMarkdown(newText);
    } else {
      setCustomNotesMarkdown(newText);
    }
  };

  const handleResetNotes = () => {
    if (selectedMode === 'exam-revision') {
      setCustomExamRevisionMarkdown(null);
    } else {
      setCustomNotesMarkdown(null);
    }
  };

  const handleRawTextChange = (text: string) => {
    setRawText(text);
    if (!text.trim()) {
      setCustomNotesMarkdown(null);
      setCustomExamRevisionMarkdown(null);
      setActiveDocId(null);
      setActiveDocCollectionId(null);
      setActiveDocTags([]);
    }
  };

  const handleLoadSample = () => {
    setRawText(SAMPLE_CHATGPT_RESPONSE);
    setSelectedMode('faithful');
    setCustomNotesMarkdown(null);
    setCustomExamRevisionMarkdown(null);
    setActiveEditorTab('source');
    setActiveDocId(null);
    setActiveDocCollectionId(null);
    setActiveDocTags(['sample', 'revision']);
  };

  const handleNewCapture = () => {
    setRawText('');
    setCustomNotesMarkdown(null);
    setCustomExamRevisionMarkdown(null);
    setActiveDocId(null);
    setActiveDocCollectionId(null);
    setActiveDocTags([]);
    setActiveEditorTab('source');
    setSelectedMode('faithful');
    setMobileTab('capture');
    setViewMode('editor');
    const textarea = document.getElementById('markdown-editor') as HTMLTextAreaElement | null;
    textarea?.focus();
  };

  const openExport = () => {
    if (!hasInput) return;
    setIsExportModalOpen(true);
  };

  // Save current active document to history
  const handleSaveToHistory = async () => {
    if (!rawText.trim()) return;

    const words = activePreviewMarkdown.trim().split(/\s+/).filter(Boolean).length;
    const baseMode: 'faithful' | 'study-notes' =
      selectedMode === 'faithful' || selectedMode === 'clean-doc'
        ? 'faithful'
        : 'study-notes';

    const saved = await storage.saveDocument({
      id: activeDocId || undefined,
      title: documentTitle || 'Untitled study document',
      sourceText: rawText,
      processedMarkdown: activePreviewMarkdown,
      mode: baseMode,
      wordCount: words,
      collectionId: activeDocCollectionId,
      tags: activeDocTags,
      status: 'ready',
    });

    setActiveDocId(saved.id);
    await refreshDocuments();
  };

  // Load a document from history into workspace
  const handleLoadDocument = async (id: string) => {
    const doc = await storage.getDocument(id, { includeTrash: true });
    if (!doc) return;

    setRawText(doc.sourceText);
    setSelectedMode(doc.mode === 'faithful' ? 'faithful' : 'notes');

    if (doc.mode === 'study-notes' && doc.processedMarkdown !== doc.sourceText) {
      setCustomNotesMarkdown(doc.processedMarkdown);
      setActiveEditorTab('review');
    } else {
      setCustomNotesMarkdown(null);
      setCustomExamRevisionMarkdown(null);
      setActiveEditorTab('source');
    }

    setActiveDocId(doc.id);
    setActiveDocCollectionId(doc.collectionId ?? null);
    setActiveDocTags(doc.tags ?? []);
    setIsHistoryDrawerOpen(false);
    setIsMobileTrashOpen(false);
    setMobileTab('capture');
    setViewMode('preview');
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

  // Milestone 5: Collection handlers
  const handleCreateCollection = async (name: string, color?: string) => {
    await storage.createCollection(name, { color });
    await refreshDocuments();
  };

  const handleRenameCollection = async (id: string, name: string) => {
    await storage.updateCollection(id, { name });
    await refreshDocuments();
  };

  const handleDeleteCollection = async (id: string) => {
    await storage.deleteCollection(id);
    if (selectedCollectionId === id) setSelectedCollectionId(null);
    if (activeDocCollectionId === id) setActiveDocCollectionId(null);
    await refreshDocuments();
  };

  const handleMoveDocumentToCollection = async (docId: string, colId: string | null) => {
    const existing = await storage.getDocument(docId, { includeTrash: true });
    if (existing) {
      await storage.saveDocument({
        ...existing,
        collectionId: colId,
      });
      if (activeDocId === docId) {
        setActiveDocCollectionId(colId);
      }
      await refreshDocuments();
    }
  };

  const handleRemoveDocumentFromCollection = async (docId: string) => {
    await handleMoveDocumentToCollection(docId, null);
  };

  // Milestone 5: Tag handlers
  const handleDeleteTag = async (tag: string) => {
    await storage.deleteTag(tag);
    if (selectedTag === tag) setSelectedTag(null);
    const norm = normalizeTag(tag);
    setActiveDocTags((prev) => prev.filter((t) => normalizeTag(t) !== norm));
    await refreshDocuments();
  };

  const handleRemoveTagFromDocument = async (docId: string, tag: string) => {
    const existing = await storage.getDocument(docId, { includeTrash: true });
    if (existing) {
      const norm = normalizeTag(tag);
      await storage.saveDocument({
        ...existing,
        tags: (existing.tags || []).filter((t) => normalizeTag(t) !== norm),
      });
      if (activeDocId === docId) {
        setActiveDocTags((prev) => prev.filter((t) => normalizeTag(t) !== norm));
      }
      await refreshDocuments();
    }
  };

  // Milestone 5: Trash handlers
  const handleRestoreDocument = async (id: string) => {
    await storage.restoreDocument(id);
    await refreshDocuments();
  };

  const handlePermanentDeleteDocument = async (id: string) => {
    await storage.permanentDeleteDocument(id);
    if (activeDocId === id) {
      setActiveDocId(null);
    }
    await refreshDocuments();
  };

  const handleEmptyTrash = async () => {
    await storage.emptyTrash();
    await refreshDocuments();
  };

  return (
    <div
      className={`app-shell ${isSidebarCollapsed ? 'sidebar-collapsed' : ''} ${
        isQueueCollapsed ? 'queue-collapsed' : ''
      }`}
    >
      <DesktopSidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        onNewCapture={handleNewCapture}
        documentCount={documents.length}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        activeNav={desktopNav}
        onSelectNav={setDesktopNav}
        collectionsCount={collections.length}
        tagsCount={tags.length}
        trashCount={trashedDocs.length}
      />

      {desktopNav === 'library' && (
        <DocumentQueue
          documents={documents}
          activeDocId={activeDocId}
          onSelectDocument={handleLoadDocument}
          onDeleteDocument={handleDeleteDocument}
          isCollapsed={isQueueCollapsed}
          onToggleCollapse={() => setIsQueueCollapsed((prev) => !prev)}
          onNewCapture={handleNewCapture}
          collections={collections}
        />
      )}

      {desktopNav === 'collections' && (
        <CollectionsView
          collections={collections}
          documents={documents}
          selectedCollectionId={selectedCollectionId}
          onSelectCollection={setSelectedCollectionId}
          onCreateCollection={handleCreateCollection}
          onRenameCollection={handleRenameCollection}
          onDeleteCollection={handleDeleteCollection}
          onSelectDocument={handleLoadDocument}
          onRemoveDocumentFromCollection={handleRemoveDocumentFromCollection}
          onMoveDocumentToCollection={handleMoveDocumentToCollection}
          onBackToLibrary={() => setDesktopNav('library')}
          onNewCapture={handleNewCapture}
        />
      )}

      {desktopNav === 'tags' && (
        <TagsView
          tags={tags}
          documents={documents}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          onDeleteTag={handleDeleteTag}
          onSelectDocument={handleLoadDocument}
          onRemoveTagFromDocument={handleRemoveTagFromDocument}
          onBackToLibrary={() => setDesktopNav('library')}
          onNewCapture={handleNewCapture}
        />
      )}

      {desktopNav === 'trash' && (
        <TrashView
          trashedDocuments={trashedDocs}
          onRestoreDocument={handleRestoreDocument}
          onPermanentDeleteDocument={handlePermanentDeleteDocument}
          onEmptyTrash={handleEmptyTrash}
          onSelectDocument={handleLoadDocument}
          onBackToLibrary={() => setDesktopNav('library')}
        />
      )}

      <div className={`workstation-viewport ${mobileTab !== 'capture' ? 'mobile-non-capture' : ''}`}>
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
                className="topbar-quiet topbar-library-btn"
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

        <div className="mobile-view-container">
          {mobileTab === 'library' && (
            <MobileLibraryView
              documents={documents}
              activeDocId={activeDocId}
              onSelectDocument={handleLoadDocument}
              onDeleteDocument={handleDeleteDocument}
              onNewCapture={handleNewCapture}
            />
          )}
          {mobileTab === 'collections' && (
            <MobileCollectionsView
              onSelectDocument={handleLoadDocument}
              onNewCapture={handleNewCapture}
            />
          )}
          {mobileTab === 'tags' && (
            <MobileTagsView
              onSelectDocument={handleLoadDocument}
              onNewCapture={handleNewCapture}
            />
          )}
          {mobileTab === 'settings' && (
            <MobileSettingsView
              theme={theme}
              onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              documentCount={documents.length}
              onClearAllDocuments={handleClearAllDocuments}
              onOpenAbout={() => setIsAboutOpen(true)}
              trashCount={trashedDocs.length}
              onOpenTrash={() => setIsMobileTrashOpen(true)}
              onRefreshData={refreshDocuments}
            />
          )}
          {isMobileTrashOpen && (
            <div className="mobile-trash-overlay" role="dialog" aria-label="Trash bin">
              <TrashView
                trashedDocuments={trashedDocs}
                onRestoreDocument={handleRestoreDocument}
                onPermanentDeleteDocument={handlePermanentDeleteDocument}
                onEmptyTrash={handleEmptyTrash}
                onSelectDocument={handleLoadDocument}
                onBackToLibrary={() => setIsMobileTrashOpen(false)}
              />
            </div>
          )}
        </div>

        <div className="workstation-content">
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
              aria-selected={selectedMode === 'clean-doc'}
              className={`mode-tab ${selectedMode === 'clean-doc' ? 'active' : ''}`}
              onClick={() => handleSelectMode('clean-doc')}
              title="Strips conversational AI filler and copy button artifacts"
            >
              <span className="mode-index">Mode 2</span>
              <span className="mode-copy">
                <span className="mode-name">Clean document</span>
                <span className="mode-description">Strip AI filler</span>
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
              <span className="mode-index">Mode 3</span>
              <span className="mode-copy">
                <span className="mode-name">Study notes</span>
                <span className="mode-description">Shape for revision</span>
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedMode === 'exam-revision'}
              className={`mode-tab ${selectedMode === 'exam-revision' ? 'active' : ''}`}
              onClick={() => handleSelectMode('exam-revision')}
              title="High-yield study sheet with flashcards, quick formula sheet, and checklists"
            >
              <span className="mode-index">Mode 4</span>
              <span className="mode-copy">
                <span className="mode-name">Exam revision</span>
                <span className="mode-description">High-yield flashcards</span>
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
                onSelectMode={handleSelectMode}
                notesText={activeNotesForMode}
                onNotesTextChange={handleNotesTextChange}
                isNotesCustomEdited={isNotesCustomEdited}
                onResetNotes={handleResetNotes}
                activeEditorTab={activeEditorTab}
                onSelectEditorTab={setActiveEditorTab}
                notesStats={studyNotesStats}
                onReviewDocument={() => setViewMode('preview')}
                collections={collections}
                selectedCollectionId={activeDocCollectionId}
                onSelectCollection={setActiveDocCollectionId}
                tags={activeDocTags}
                onAddTag={(tag) => {
                  const norm = normalizeTag(tag);
                  if (norm && !activeDocTags.some((t) => normalizeTag(t) === norm)) {
                    setActiveDocTags([...activeDocTags, norm]);
                  }
                }}
                onRemoveTag={(tag) => {
                  const norm = normalizeTag(tag);
                  setActiveDocTags(activeDocTags.filter((t) => normalizeTag(t) !== norm));
                }}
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
                onBackToEditor={() => setViewMode('editor')}
                onOpenExport={openExport}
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
            <a href={CREATOR.linkedin} target="_blank" rel="noopener noreferrer" title="LinkedIn">
              LinkedIn <ExternalLinkIcon size={11} />
            </a>
          </nav>
        </div>

        <div className="footer-meta">
          <span className="local-note">
            <LockIcon size={12} />
            Your library is stored on this device. StudyPDF doesn't upload your documents to a cloud service.
          </span>
        </div>
      </footer>
      </div>
      </div>

      <MobileTabBar
        activeTab={mobileTab}
        onSelectTab={setMobileTab}
        documentCount={documents.length}
      />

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

      {isSettingsModalOpen && (
        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          theme={theme}
          onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          onRefreshData={refreshDocuments}
          onOpenAbout={() => setIsAboutOpen(true)}
          onOpenTrash={() => {
            setDesktopNav('trash');
          }}
        />
      )}

      {isAboutOpen && <AboutModal onClose={() => setIsAboutOpen(false)} />}
    </div>
  );
}

export default App;
