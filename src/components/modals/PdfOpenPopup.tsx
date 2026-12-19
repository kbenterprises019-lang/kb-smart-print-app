import { BookOpen, FileType, PenTool, Printer, X, Smartphone } from 'lucide-react';
import type { CloudDocument, Language } from '../../types';

export interface PdfOpenTarget {
  doc: CloudDocument;
  sizeLabel: string;
  blobUrl?: string;
  fromDevice?: boolean;
}

interface PdfOpenPopupProps {
  target: PdfOpenTarget | null;
  lang: Language;
  alwaysReadPdf: boolean;
  onToggleAlwaysRead: (next: boolean) => void;
  onRead: (target: PdfOpenTarget) => void;
  onEdit: (target: PdfOpenTarget) => void;
  onPrint: (target: PdfOpenTarget) => void;
  onClose: () => void;
}

export function PdfOpenPopup({
  target,
  lang,
  alwaysReadPdf,
  onToggleAlwaysRead,
  onRead,
  onEdit,
  onPrint,
  onClose,
}: PdfOpenPopupProps) {
  if (!target) return null;

  const isKn = lang === 'kn';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isKn ? 'KB ಪ್ರಿಂಟ್‌ನಲ್ಲಿ PDF ತೆರೆಯಿರಿ' : 'Open PDF with KB Smart Print'}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 pb-6 flex flex-col gap-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="w-10 h-1 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-light-error-container/70 dark:bg-dark-error-container/40 text-light-error dark:text-dark-error flex items-center justify-center shrink-0">
              <FileType className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                <Smartphone className="w-3 h-3" aria-hidden="true" />
                <span>
                  {target.fromDevice
                    ? isKn
                      ? 'ಫೋನ್‌ನಿಂದ ತೆರೆಯಲಾಗಿದೆ'
                      : 'Opened from phone'
                    : isKn
                      ? 'KB ಪ್ರಿಂಟ್ ಆ್ಯಪ್'
                      : 'Open with KB Smart Print'}
                </span>
              </span>
              <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {target.doc.name}
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {target.doc.pages} {target.doc.pages === 1 ? 'page' : 'pages'} · {target.sizeLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close popup"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Action options */}
        <div className="flex flex-col gap-2.5">
          {/* Primary Default: Reading Mode */}
          <button
            type="button"
            onClick={() => onRead(target)}
            className="w-full p-3.5 rounded-2xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center gap-3 text-left hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-title text-[15px] font-bold">
                {isKn ? 'PDF ಓದಿ (ರೀಡಿಂಗ್ ಮೋಡ್)' : 'Read PDF (Reading Mode)'}
              </span>
              <span className="font-body text-xs opacity-90">
                {isKn
                  ? 'ಸ್ಪಷ್ಟ ಲೈಟ್, ಸೆಪಿಯಾ ಮತ್ತು ಡಾರ್ಕ್ ಓದುವಿಕೆ'
                  : 'Distraction-free viewer with zoom & paper themes'}
              </span>
            </div>
          </button>

          {/* Secondary Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onEdit(target)}
              className="p-3 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2.5 text-left hover:bg-light-surface-container transition-colors cursor-pointer"
            >
              <PenTool className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {isKn ? 'ಎಡಿಟ್ ಮಾಡಿ' : 'Edit & Annotate'}
                </span>
                <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {isKn ? 'PDF ಸ್ಟುಡಿಯೋ' : 'Notes & markup'}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onPrint(target)}
              className="p-3 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2.5 text-left hover:bg-light-surface-container transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {isKn ? 'ಪ್ರಿಂಟ್ ಮಾಡಿ' : 'Send to Print'}
                </span>
                <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {isKn ? 'B&W / ಕಲರ್' : 'B&W or Colour'}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Always read checkbox */}
        <label className="flex items-center gap-2.5 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant cursor-pointer select-none">
          <input
            type="checkbox"
            checked={alwaysReadPdf}
            onChange={(e) => onToggleAlwaysRead(e.target.checked)}
            className="w-4 h-4 rounded accent-[#0037B0] cursor-pointer"
          />
          <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isKn
              ? 'ಯಾವಾಗಲೂ PDF ಗಳನ್ನು ರೀಡಿಂಗ್ ಮೋಡ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ'
              : 'Always open PDFs in Reading Mode'}
          </span>
        </label>
      </div>
    </div>
  );
}
