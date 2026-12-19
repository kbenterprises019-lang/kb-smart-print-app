import { useEffect, useState } from 'react';
import { X, Minus, Plus } from 'lucide-react';
import type { PaperSize, PrintSides, QueuedFile } from '../../types';
import { calculateFilePrice, formatINR } from '../../utils/pricing';

interface PrintOptionsSheetProps {
  file: QueuedFile | null;
  onClose: () => void;
  onSave: (fileId: string, updates: Pick<QueuedFile, 'paperSize' | 'sides' | 'pageRange' | 'copies'>) => void;
}

export function PrintOptionsSheet({ file, onClose, onSave }: PrintOptionsSheetProps) {
  const [paperSize, setPaperSize] = useState<PaperSize>('A4');
  const [sides, setSides] = useState<PrintSides>('double');
  const [pageRange, setPageRange] = useState('All');
  const [copies, setCopies] = useState(1);

  useEffect(() => {
    if (file) {
      setPaperSize(file.paperSize);
      setSides(file.sides);
      setPageRange(file.pageRange);
      setCopies(file.copies);
    }
  }, [file]);

  if (!file) return null;

  const previewPrice = calculateFilePrice({
    ...file,
    paperSize,
    sides,
    pageRange,
    copies,
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] flex flex-col justify-end md:items-center md:justify-center md:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-opts-title"
        className="animate-sheet-up w-full max-w-md rounded-t-[20px] md:rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t md:border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto -mt-1" />

        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5 min-w-0">
            <h2
              id="print-opts-title"
              className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              Print Options
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {file.name} · {file.pages} pages · {file.category === 'bw' ? 'Black & White' : 'CMYK Colour'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        {/* Paper Size */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Paper Size
          </span>
          <div className="grid grid-cols-2 gap-2">
            {([
              { id: 'A4', label: 'A4 Standard' },
              { id: 'A3', label: 'A3 Large' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaperSize(opt.id)}
                className={`min-h-11 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  paperSize === opt.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sides */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sides
          </span>
          <div className="grid grid-cols-2 gap-2">
            {([
              { id: 'single', label: 'Single-Sided' },
              { id: 'double', label: 'Double-Sided' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSides(opt.id)}
                className={`min-h-11 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  sides === opt.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Page Range & Copies */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="page-range-input"
              className="text-xs font-semibold tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Page Range
            </label>
            <input
              id="page-range-input"
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder={`All (1–${file.pages})`}
              className="min-h-11 px-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Copies
            </span>
            <div className="flex items-center justify-between min-h-11 px-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                aria-label="Decrease copies"
                onClick={() => setCopies((c) => Math.max(1, c - 1))}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="font-mono text-sm font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {copies}
              </span>
              <button
                type="button"
                aria-label="Increase copies"
                onClick={() => setCopies((c) => Math.min(99, c + 1))}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Total & Save */}
        <footer className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              File Total
            </span>
            <span className="font-mono text-xl font-bold text-light-primary dark:text-dark-primary tabular-nums">
              {formatINR(previewPrice)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onSave(file.id, {
                paperSize,
                sides,
                pageRange: pageRange.trim() || `All (1–${file.pages})`,
                copies,
              });
              onClose();
            }}
            className="flex-1 min-h-11 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            Save Print Options
          </button>
        </footer>
      </section>
    </div>
  );
}
