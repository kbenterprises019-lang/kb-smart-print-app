import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  PenTool,
  Printer,
  FolderOpen,
  ScrollText,
  File,
  Sun,
  Moon,
  BookOpen,
  Download,
} from 'lucide-react';
import type { CloudDocument } from '../../types';

type ReaderTheme = 'light' | 'sepia' | 'dark';
type ViewMode = 'scroll' | 'single';

interface PdfReaderModalProps {
  doc: CloudDocument | null;
  blobUrl?: string;
  onClose: () => void;
  onEdit: (doc: CloudDocument) => void;
  onPrint: (doc: CloudDocument) => void;
  onPickLocalPdf: (file: File) => void;
}

const THEME_STYLES: Record<
  ReaderTheme,
  { shell: string; bar: string; paper: string; text: string; muted: string; border: string }
> = {
  light: {
    shell: 'bg-[#EEF2F8] text-[#111C2D]',
    bar: 'bg-white/95 border-[#DCE2EE] text-[#111C2D]',
    paper: 'bg-white text-[#1A202C] border-[#DCE2EE]',
    text: 'text-[#1A202C]',
    muted: 'text-[#5A6577]',
    border: 'border-[#DCE2EE]',
  },
  sepia: {
    shell: 'bg-[#EDE3CE] text-[#3B2F23]',
    bar: 'bg-[#F6EFE0]/95 border-[#DDD0B6] text-[#3B2F23]',
    paper: 'bg-[#FBF5E8] text-[#3B2F23] border-[#DDD0B6]',
    text: 'text-[#3B2F23]',
    muted: 'text-[#6E5C48]',
    border: 'border-[#DDD0B6]',
  },
  dark: {
    shell: 'bg-[#07111F] text-[#E6ECFA]',
    bar: 'bg-[#0C1B30]/95 border-[#1E3250] text-[#E6ECFA]',
    paper: 'bg-[#10233D] text-[#E6ECFA] border-[#1E3250]',
    text: 'text-[#E6ECFA]',
    muted: 'text-[#9EB0CE]',
    border: 'border-[#1E3250]',
  },
};

export function PdfReaderModal({
  doc,
  blobUrl,
  onClose,
  onEdit,
  onPrint,
  onPickLocalPdf,
}: PdfReaderModalProps) {
  const [theme, setTheme] = useState<ReaderTheme>('light');
  const [viewMode, setViewMode] = useState<ViewMode>('scroll');
  const [zoom, setZoom] = useState<number>(100);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const totalPages = Math.max(1, doc?.pages || 1);
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const styles = THEME_STYLES[theme];

  const pageNumbers = useMemo(() => {
    const count = Math.min(totalPages, 12);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [totalPages]);

  if (!doc) return null;

  const effectivePdfUrl = blobUrl || doc.dataUrl;
  const isPdfUrl = Boolean(
    effectivePdfUrl &&
      (effectivePdfUrl.startsWith('blob:') || effectivePdfUrl.startsWith('data:application/pdf')),
  );
  const progressPct = Math.round((safePage / totalPages) * 100);

  const renderSamplePage = (pageNum: number) => {
    const note = doc.pdfNotes?.[pageNum];
    const scaleStyle = { transform: `scale(${zoom / 100})`, transformOrigin: 'top center' };
    return (
      <article
        key={pageNum}
        className={`w-full max-w-[740px] mx-auto rounded-xl border shadow-sm p-6 sm:p-10 flex flex-col gap-5 transition-colors ${styles.paper}`}
        style={zoom !== 100 ? scaleStyle : undefined}
      >
        <div className={`flex items-center justify-between text-xs pb-3 border-b ${styles.border} ${styles.muted}`}>
          <span className="truncate max-w-[70%] font-medium">{doc.name}</span>
          <span className="font-mono tabular-nums">
            Page {pageNum} / {totalPages}
          </span>
        </div>

        {pageNum === 1 ? (
          <header className="flex flex-col gap-2">
            <span className={`text-[11px] font-semibold uppercase tracking-wider ${styles.muted}`}>
              KB Smart Print · Reading View
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold leading-tight">
              {doc.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ')}
            </h1>
            <p className={`text-sm ${styles.muted}`}>{doc.subtitle}</p>
          </header>
        ) : (
          <h2 className="font-headline text-lg sm:text-xl font-bold">
            Section {pageNum}: Key Highlights &amp; Notes
          </h2>
        )}

        <div className="flex flex-col gap-3.5 text-[15px] leading-[1.75] font-body">
          {pageNum === 1 ? (
            <>
              <p>
                This document is open in distraction-free Reading Mode inside KB Smart Print. Switch
                between Light, Sepia, and Dark paper themes, zoom comfortably on small phone screens,
                or jump straight to Edit &amp; Print when you are ready.
              </p>
              <p>
                ಎಲ್ಲಾ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಪಠ್ಯಗಳು ಸ್ಪಷ್ಟ ಯುನಿಕೋಡ್ ಫಾಂಟ್‌ನಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ. ನಿಮ್ಮ
                ಫೋನ್‌ನಿಂದ ನೇರವಾಗಿ ಯಾವುದೇ PDF ಫೈಲ್ ತೆರೆಯಲು ಕೆಳಗಿನ &ldquo;Open PDF&rdquo; ಬಟನ್ ಬಳಸಿ.
              </p>
            </>
          ) : (
            <>
              <p>
                Continued content from page {pageNum}. Margins, line spacing, and contrast are tuned
                for effortless mobile reading so you can review assignments, bills, forms, and study
                notes without pinching and panning.
              </p>
              <div className={`p-4 rounded-xl border ${styles.border} ${theme === 'dark' ? 'bg-white/5' : 'bg-black/[0.02]'}`}>
                <p className="text-sm font-semibold mb-1">Summary checkpoint · Page {pageNum}</p>
                <p className={`text-sm ${styles.muted}`}>
                  Ready for duplex A4 B&amp;W or CMYK Colour printing at your selected KB Smart Print
                  branch with 24/7 cloud queue pickup.
                </p>
              </div>
            </>
          )}

          {note && (
            <div className={`p-3.5 rounded-xl border-l-4 border-[#0037B0] ${theme === 'dark' ? 'bg-[#0037B0]/20' : 'bg-[#EFF4FF]'}`}>
              <p className="text-xs font-semibold text-[#0037B0] dark:text-[#B7C4FF] mb-1">
                Saved Annotation
              </p>
              <p className="text-sm">{note}</p>
            </div>
          )}
        </div>

        <footer className={`mt-auto pt-4 border-t flex items-center justify-between text-[11px] ${styles.border} ${styles.muted}`}>
          <span>KB Smart Print Reader</span>
          <span>{doc.updatedLabel}</span>
        </footer>
      </article>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${styles.shell}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Reading ${doc.name}`}
    >
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) {
            onPickLocalPdf(picked);
            setCurrentPage(1);
          }
          e.target.value = '';
        }}
      />

      {/* Top Reader Bar */}
      <header className={`relative border-b backdrop-blur-md px-3 sm:px-4 h-14 flex items-center justify-between gap-2 shrink-0 ${styles.bar}`}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="flex flex-col min-w-0">
            <span className="font-title text-sm font-bold truncate">{doc.name}</span>
            <span className={`text-[11px] truncate ${styles.muted}`}>
              Reading Mode · {safePage}/{totalPages} {totalPages === 1 ? 'page' : 'pages'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Theme Switcher */}
          <div className={`inline-flex items-center rounded-xl border p-0.5 ${styles.border}`}>
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-label="Light reading theme"
              title="Light"
              className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                theme === 'light' ? 'bg-[#0037B0] text-white' : styles.muted
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('sepia')}
              aria-label="Sepia reading theme"
              title="Sepia"
              className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                theme === 'sepia' ? 'bg-[#8A6842] text-white' : styles.muted
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-label="Dark reading theme"
              title="Dark"
              className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                theme === 'dark' ? 'bg-[#B7C4FF] text-[#031427]' : styles.muted
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onEdit(doc)}
            className={`hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${styles.border} hover:bg-black/5`}
          >
            <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onPrint(doc)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#0037B0] text-white text-xs font-semibold hover:bg-[#1D4ED8] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden xs:inline">Print</span>
          </button>
        </div>

        {/* Reading Progress Bar */}
        <div
          className="absolute bottom-0 left-0 h-[2px] bg-[#0037B0] transition-all"
          style={{ width: `${progressPct}%` }}
          aria-hidden="true"
        />
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-auto p-3 sm:p-6">
        {isPdfUrl && effectivePdfUrl ? (
          <div className="w-full h-full min-h-[70vh] flex flex-col gap-3 max-w-5xl mx-auto">
            <div className={`flex-1 rounded-2xl overflow-hidden border ${styles.border} bg-white`}>
              <object
                data={`${effectivePdfUrl}#page=${safePage}&zoom=${zoom}`}
                type="application/pdf"
                className="w-full h-full min-h-[68vh]"
                aria-label={doc.name}
              >
                <iframe
                  src={`${effectivePdfUrl}#page=${safePage}`}
                  title={doc.name}
                  className="w-full h-full min-h-[68vh] border-0"
                />
              </object>
            </div>
            <div className="flex items-center justify-center">
              <a
                href={effectivePdfUrl}
                download={doc.name}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border ${styles.border} ${styles.muted} hover:underline`}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download / Open natively if blank on mobile</span>
              </a>
            </div>
          </div>
        ) : viewMode === 'single' ? (
          <div className="py-2">{renderSamplePage(safePage)}</div>
        ) : (
          <div className="flex flex-col gap-5 py-2">
            {pageNumbers.map((num) => renderSamplePage(num))}
            {totalPages > pageNumbers.length && (
              <p className={`text-center text-xs py-3 ${styles.muted}`}>
                Showing first {pageNumbers.length} of {totalPages} pages.
              </p>
            )}
          </div>
        )}
      </main>

      {/* Bottom Reading Toolbar */}
      <footer className={`border-t backdrop-blur-md px-3 sm:px-4 h-14 flex items-center justify-between gap-2 shrink-0 ${styles.bar}`}>
        {/* Page Nav */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="w-9 h-9 rounded-xl flex items-center justify-center disabled:opacity-35 hover:bg-black/5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="font-mono text-xs font-semibold tabular-nums min-w-[54px] text-center">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="w-9 h-9 rounded-xl flex items-center justify-center disabled:opacity-35 hover:bg-black/5 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(70, z - 15))}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(100)}
            className="font-mono text-xs font-semibold tabular-nums px-1.5 min-w-[44px] text-center cursor-pointer"
            title="Reset zoom"
          >
            {zoom}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(160, z + 15))}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scroll / Single & Open Local PDF */}
        <div className="flex items-center gap-1.5">
          {!isPdfUrl && (
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'scroll' ? 'single' : 'scroll'))}
              aria-label={viewMode === 'scroll' ? 'Switch to single page' : 'Switch to continuous scroll'}
              title={viewMode === 'scroll' ? 'Single page' : 'Continuous scroll'}
              className={`h-9 px-2.5 rounded-xl border inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${styles.border}`}
            >
              {viewMode === 'scroll' ? (
                <File className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ScrollText className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden md:inline">{viewMode === 'scroll' ? 'Page' : 'Scroll'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={`h-9 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${styles.border}`}
            title="Open PDF from phone"
          >
            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Open PDF</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
