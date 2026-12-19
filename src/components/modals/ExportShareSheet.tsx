import { X, Download, CloudUpload, Share2, Printer, ChevronRight } from 'lucide-react';

interface ExportShareSheetProps {
  open: boolean;
  fileName: string;
  onClose: () => void;
  onDownload: () => void;
  onSaveCloud: () => void;
  onShare: () => void;
  onSendToPrint: () => void;
}

export function ExportShareSheet({
  open,
  fileName,
  onClose,
  onDownload,
  onSaveCloud,
  onShare,
  onSendToPrint,
}: ExportShareSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] flex flex-col justify-end md:items-center md:justify-center md:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        className="animate-sheet-up w-full max-w-md rounded-t-[20px] md:rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t md:border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto -mt-1" />

        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5 min-w-0">
            <h2
              id="export-title"
              className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              Export &amp; Share
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {fileName} · Latest edits saved
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export sheet"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface overflow-hidden">
          <button
            type="button"
            onClick={() => {
              onDownload();
              onClose();
            }}
            className="p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Download className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Save Copy to Device
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Download to Downloads/KB Smart Print
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              onSaveCloud();
              onClose();
            }}
            className="p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CloudUpload className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Save to KB Cloud Storage
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Syncs across app &amp; web account
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              onShare();
              onClose();
            }}
            className="p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Share2 className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Share via WhatsApp or Other Apps
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Send exported file directly
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>
        </div>

        <footer>
          <button
            type="button"
            onClick={() => {
              onSendToPrint();
              onClose();
            }}
            className="w-full min-h-11 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Send to Print Studio Cart</span>
          </button>
        </footer>
      </section>
    </div>
  );
}
