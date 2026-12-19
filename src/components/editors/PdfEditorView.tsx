import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Printer,
  Undo2,
  Redo2,
  Search,
  Save,
  Download,
  Share2,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  PenLine,
  Type,
  Contrast,
  RotateCw,
  Merge,
  FilePlus2,
  X,
} from 'lucide-react';
import type { CloudDocument } from '../../types';
import { mergePdfFiles, triggerDownload } from '../../utils/pdfUtils';

interface PdfEditorViewProps {
  doc: CloudDocument;
  onBack: () => void;
  onSaveNotes: (docId: string, notes: Record<number, string>) => void;
  onOpenExport: (docName: string, onDownload: () => void) => void;
  onSendToPrint: (doc: CloudDocument) => void;
  onNotify: (msg: string, tone?: 'default' | 'success' | 'warning' | 'error') => void;
}

type PdfToolTab = 'annotate' | 'text' | 'invert' | 'rotate' | 'merge';

const SAMPLE_PAGES: Array<{ chapter: string; heading: string; body: string; kannada: string }> = [
  {
    chapter: 'CHAPTER 1 · OVERVIEW',
    heading: '1.1 Smart Print Problem Statement',
    body: 'Students and local offices spend unnecessary time waiting at print counters for file transfers, format corrections, and payment confirmation.',
    kannada: 'ಗ್ರಾಹಕರು ಮೊಬೈಲ್‌ನಿಂದ ನೇರವಾಗಿ PDF, Word, Excel ಫೈಲ್‌ಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಬಹುದು.',
  },
  {
    chapter: 'CHAPTER 1 · ARCHITECTURE',
    heading: '1.2 Offline-Resilient Cloud Queue',
    body: 'When a branch shop PC goes offline overnight, verified UPI orders remain safely queued in cloud storage and print automatically upon reconnection.',
    kannada: 'ಅಂಗಡಿ PC ಆಫ್‌ಲೈನ್ ಆಗಿದ್ದರೂ 24/7 ಕ್ಲೌಡ್ ಕ್ಯೂ ಸುರಕ್ಷಿತವಾಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ.',
  },
  {
    chapter: 'CHAPTER 2 · SYSTEM ARCHITECTURE',
    heading: '2.1 Cloud Print Queue Synchronization',
    body: 'Every document uploaded from the mobile client is encrypted in transit and stored in the branch cloud queue until verified UPI payment is confirmed.',
    kannada: 'Kannada Unicode fonts (ಕನ್ನಡ ಯೂನಿಕೋಡ್) are embedded automatically during PDF export so local-language forms render accurately at 600 DPI.',
  },
  {
    chapter: 'CHAPTER 2 · SECURITY',
    heading: '2.2 Automatic 24-Hour File Purge',
    body: 'After pickup confirmation at the counter QR scanner, print job files are scheduled for permanent deletion within 24 hours.',
    kannada: 'ಪಿಕಪ್ ಆದ 24 ಗಂಟೆಗಳ ನಂತರ ಎಲ್ಲಾ ದಾಖಲೆಗಳು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಅಳಿಸಲ್ಪಡುತ್ತವೆ.',
  },
];

export function PdfEditorView({
  doc,
  onBack,
  onSaveNotes,
  onOpenExport,
  onSendToPrint,
  onNotify,
}: PdfEditorViewProps) {
  const totalPages = Math.max(1, doc.pages || 42);
  const [page, setPage] = useState(Math.min(3, totalPages));
  const [zoom, setZoom] = useState(100);
  const [inverted, setInverted] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [activeTool, setActiveTool] = useState<PdfToolTab>('annotate');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [notesHistory, setNotesHistory] = useState<Array<Record<number, string>>>([
    doc.pdfNotes || { 3: 'Print pages 1–42 double-sided on Canon 6575 III.' },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [draftNote, setDraftNote] = useState('');
  const [customTextOverlay, setCustomTextOverlay] = useState<Record<number, string>>({});
  const [draftText, setDraftText] = useState('');
  const mergeInputRef = useRef<HTMLInputElement>(null);

  const currentNotes = notesHistory[historyIndex] || {};
  const pageContent = SAMPLE_PAGES[(page - 1) % SAMPLE_PAGES.length];

  const pushNotes = (next: Record<number, string>) => {
    const sliced = notesHistory.slice(0, historyIndex + 1);
    sliced.push(next);
    setNotesHistory(sliced);
    setHistoryIndex(sliced.length - 1);
  };

  const handleSave = () => {
    onSaveNotes(doc.id, currentNotes);
    onNotify('PDF edits saved to KB Cloud', 'success');
  };

  const handleExportDownload = () => {
    const lines = [
      `DOCUMENT: ${doc.name}`,
      `TOTAL PAGES: ${totalPages}`,
      `INVERTED INK-SAVE: ${inverted ? 'YES' : 'NO'}`,
      `ROTATION: ${rotation} deg`,
      '',
      'ANNOTATIONS:',
      ...Object.entries(currentNotes).map(([p, text]) => `Page ${p}: ${text}`),
      ...Object.entries(customTextOverlay).map(([p, text]) => `Page ${p} Text Note: ${text}`),
    ];
    triggerDownload(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), `${doc.name}_annotated.txt`);
    onNotify(`Downloaded ${doc.name}`, 'success');
  };

  const handleMergeFiles = async (files: FileList | null) => {
    if (!files || files.length < 2) {
      onNotify('Select at least 2 PDF files to merge', 'warning');
      return;
    }
    try {
      const mergedBlob = await mergePdfFiles(Array.from(files));
      triggerDownload(mergedBlob, 'KB_Merged_Document.pdf');
      onNotify(`Merged ${files.length} PDFs and downloaded!`, 'success');
    } catch {
      onNotify('Could not merge PDFs. Ensure files are valid and unlocked.', 'error');
    }
  };

  const highlightSearch = (text: string) => {
    const q = searchTerm.trim();
    if (!q) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-light-tertiary-container text-light-on-tertiary-container rounded px-0.5">
          {text.slice(idx, idx + q.length)}
        </mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  return (
    <div className="min-h-screen w-full bg-light-surface-container-low dark:bg-dark-surface flex flex-col">
      {/* Task Flow Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-3 md:px-6 py-2.5 flex flex-col gap-2">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-[15px] md:text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {doc.name}
              </h1>
              <span className="font-body text-[11px] md:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Saved · {totalPages} pages · Built-in PDF Editor
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSendToPrint(doc)}
            className="inline-flex items-center justify-center gap-1.5 min-h-10 px-3.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold shrink-0 hover:bg-light-primary-container cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>

        {/* Secondary Action Row */}
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Undo"
              disabled={historyIndex <= 0}
              onClick={() => setHistoryIndex((i) => Math.max(0, i - 1))}
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Redo"
              disabled={historyIndex >= notesHistory.length - 1}
              onClick={() => setHistoryIndex((i) => Math.min(notesHistory.length - 1, i + 1))}
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-40 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Search text in PDF"
              onClick={() => setSearchOpen((v) => !v)}
              className={`w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                searchOpen
                  ? 'bg-light-surface-container text-light-primary dark:bg-dark-surface-container-high dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSave}
              className="min-h-8 px-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save</span>
            </button>
            <button
              type="button"
              aria-label="Export PDF"
              onClick={() => onOpenExport(doc.name, handleExportDownload)}
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Share PDF"
              onClick={() => onOpenExport(doc.name, handleExportDownload)}
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="max-w-5xl w-full mx-auto flex items-center gap-2 pt-1">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Find text on page (e.g. UPI, Kannada, cloud)..."
              className="flex-1 min-h-9 px-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface-variant cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      {/* Main Viewport Canvas */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-5 pb-28 flex flex-col gap-4">
        {/* Page Nav & Zoom Bar */}
        <div className="flex items-center justify-between gap-2 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl px-3 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-mono text-xs font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums min-w-[54px] text-center">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Zoom out"
              disabled={zoom <= 75}
              onClick={() => setZoom((z) => Math.max(75, z - 25))}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-mono text-xs font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums min-w-[44px] text-center">
              {zoom}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={zoom >= 150}
              onClick={() => setZoom((z) => Math.min(150, z + 25))}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Simulated A4 Sheet */}
        <div className="w-full overflow-x-auto pb-2">
          <article
            aria-label={`PDF Page ${page} Preview`}
            style={{
              transform: `rotate(${rotation}deg)`,
              fontSize: `${zoom}%`,
            }}
            className={`w-full max-w-2xl mx-auto rounded-xl border border-light-outline-variant p-6 md:p-10 flex flex-col gap-5 transition-all duration-150 shadow-sm ${
              inverted
                ? 'bg-[#0B1C30] text-[#F8F9FF] invert-0 border-[#434655]'
                : 'bg-white text-[#0B1C30]'
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-2.5 text-xs ${inverted ? 'border-[#434655] text-[#C4C5D7]' : 'border-[#C4C5D7] text-[#434655]'}`}>
              <span className="font-semibold tracking-wide">{pageContent.chapter}</span>
              <span className="font-mono tabular-nums">P. {String(page).padStart(2, '0')}</span>
            </div>

            <h2 className="font-headline text-xl font-bold leading-snug">
              {highlightSearch(pageContent.heading)}
            </h2>

            <p className="font-body text-sm leading-relaxed text-pretty">
              {highlightSearch(pageContent.body)}
            </p>

            {/* Annotation Highlight */}
            {currentNotes[page] && (
              <div className="rounded-lg bg-[#FEF3C7] text-[#78350F] p-3.5 flex items-start gap-2.5">
                <PenLine className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-body text-xs leading-relaxed">
                  <strong>Annotation:</strong> {highlightSearch(currentNotes[page])}
                </p>
              </div>
            )}

            {customTextOverlay[page] && (
              <div className={`rounded-lg border border-dashed p-3 text-xs leading-relaxed ${inverted ? 'border-[#68DBA9] text-[#BEFFDC]' : 'border-[#0037B0] text-[#0037B0] bg-[#EFF4FF]'}`}>
                {customTextOverlay[page]}
              </div>
            )}

            <p className={`font-body text-sm leading-relaxed text-pretty ${inverted ? 'text-[#C4C5D7]' : 'text-[#434655]'}`}>
              {highlightSearch(pageContent.kannada)}
            </p>
          </article>
        </div>

        {/* Contextual Tool Panel */}
        {activeTool === 'annotate' && (
          <div className="max-w-2xl w-full mx-auto rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-2.5">
            <label htmlFor="pdf-note-input" className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Add / Edit Annotation for Page {page}
            </label>
            <div className="flex gap-2">
              <input
                id="pdf-note-input"
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Type highlight note (e.g. Print 2 copies duplex)..."
                className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
              <button
                type="button"
                onClick={() => {
                  if (!draftNote.trim()) return;
                  pushNotes({ ...currentNotes, [page]: draftNote.trim() });
                  setDraftNote('');
                  onNotify(`Annotation added to page ${page}`, 'success');
                }}
                className="min-h-10 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold shrink-0 cursor-pointer"
              >
                Add Note
              </button>
            </div>
          </div>
        )}

        {activeTool === 'text' && (
          <div className="max-w-2xl w-full mx-auto rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-2.5">
            <label htmlFor="pdf-text-input" className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Insert Text Block on Page {page} (English / ಕನ್ನಡ)
            </label>
            <div className="flex gap-2">
              <input
                id="pdf-text-input"
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Enter text or ಕನ್ನಡ note..."
                className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
              <button
                type="button"
                onClick={() => {
                  if (!draftText.trim()) return;
                  setCustomTextOverlay((prev) => ({ ...prev, [page]: draftText.trim() }));
                  setDraftText('');
                  onNotify(`Text block added to page ${page}`, 'success');
                }}
                className="min-h-10 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold shrink-0 cursor-pointer"
              >
                Insert
              </button>
            </div>
          </div>
        )}

        {activeTool === 'merge' && (
          <div className="max-w-2xl w-full mx-auto rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              ref={mergeInputRef}
              type="file"
              accept=".pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleMergeFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Merge Real PDF Files
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Select 2 or more PDF files from your device to combine into one A4 PDF.
              </span>
            </div>
            <button
              type="button"
              onClick={() => mergeInputRef.current?.click()}
              className="min-h-10 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>Choose PDFs to Merge</span>
            </button>
          </div>
        )}
      </main>

      {/* Bottom Editing Toolbar */}
      <nav
        aria-label="PDF editing toolbar"
        className="fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant"
      >
        <div className="max-w-md mx-auto grid grid-cols-5 h-16">
          <button
            type="button"
            onClick={() => setActiveTool('annotate')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTool === 'annotate'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <PenLine className="w-5 h-5" aria-hidden="true" />
            <span>Annotate</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('text')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTool === 'text'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <Type className="w-5 h-5" aria-hidden="true" />
            <span>Text</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInverted((v) => !v);
              setActiveTool('invert');
              onNotify(!inverted ? 'Ink-saving invert mode enabled' : 'Normal white page restored', 'default');
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              inverted
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <Contrast className="w-5 h-5" aria-hidden="true" />
            <span>Invert</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRotation((r) => (r + 90) % 360);
              setActiveTool('rotate');
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              rotation !== 0
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <RotateCw className="w-5 h-5" aria-hidden="true" />
            <span>Rotate</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('merge')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTool === 'merge'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <Merge className="w-5 h-5" aria-hidden="true" />
            <span>Merge</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
