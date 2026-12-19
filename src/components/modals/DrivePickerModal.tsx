import { X, HardDrive, FileType, FileText, FileSpreadsheet, Presentation, Image as ImageIcon, Plus } from 'lucide-react';
import type { CloudDocument, PrintCategory } from '../../types';
import { DRIVE_SAMPLE_FILES } from '../../data/initialData';
import { formatBytes } from '../../utils/pricing';

interface DrivePickerModalProps {
  open: boolean;
  targetCategory: PrintCategory;
  cloudDocs: CloudDocument[];
  onClose: () => void;
  onPickSample: (item: { name: string; docType: CloudDocument['docType']; pages: number; sizeBytes: number }) => void;
  onPickCloudDoc: (doc: CloudDocument) => void;
}

export function DrivePickerModal({
  open,
  targetCategory,
  cloudDocs,
  onClose,
  onPickSample,
  onPickCloudDoc,
}: DrivePickerModalProps) {
  if (!open) return null;

  const iconFor = (docType: CloudDocument['docType']) => {
    if (docType === 'pdf') return <FileType className="w-5 h-5 text-light-error dark:text-dark-error shrink-0" aria-hidden="true" />;
    if (docType === 'excel') return <FileSpreadsheet className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />;
    if (docType === 'ppt') return <Presentation className="w-5 h-5 text-light-tertiary dark:text-dark-tertiary shrink-0" aria-hidden="true" />;
    if (docType === 'image') return <ImageIcon className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />;
    return <FileText className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] flex flex-col justify-end md:items-center md:justify-center md:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="drive-title"
        className="animate-sheet-up w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-t-[20px] md:rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t md:border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto -mt-1" />

        <header className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <HardDrive className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
            <div className="flex flex-col">
              <h2 id="drive-title" className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                KB Cloud &amp; Google Drive
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Select a file to add to {targetCategory === 'bw' ? 'Black & White' : 'Colour'} queue
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drive picker"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Saved KB Cloud Documents
          </span>
          <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-xl border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            {cloudDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  onPickCloudDoc(doc);
                  onClose();
                }}
                className="p-3.5 flex items-center justify-between gap-3 text-left bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {iconFor(doc.docType)}
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {doc.name}
                    </span>
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {doc.pages} pages · {doc.sizeMB.toFixed(1)} MB
                    </span>
                  </div>
                </div>
                <Plus className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Google Drive (1 GB Connected)
          </span>
          <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant rounded-xl border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            {DRIVE_SAMPLE_FILES.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  onPickSample(item);
                  onClose();
                }}
                className="p-3.5 flex items-center justify-between gap-3 text-left bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {iconFor(item.docType)}
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.name}
                    </span>
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.pages} {item.pages === 1 ? 'page' : 'pages'} · {formatBytes(item.sizeBytes)}
                    </span>
                  </div>
                </div>
                <Plus className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
