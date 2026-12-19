import { useRef, useState } from 'react';
import {
  CloudUpload,
  Upload,
  HardDrive,
  FileType,
  SlidersHorizontal,
  Eye,
  Trash2,
  ImagePlus,
  ShieldCheck,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  Branch,
  Language,
  PhotoCombineMode,
  PhotoGridLayout,
  PrintCategory,
  QueuedFile,
} from '../../types';
import { I18N } from '../../data/i18n';
import { calculateFilePrice, formatINR, parsePageRangeCount } from '../../utils/pricing';

interface PrintViewProps {
  lang: Language;
  branch: Branch;
  queuedFiles: QueuedFile[];
  photoCombineMode: PhotoCombineMode;
  photoGridLayout: PhotoGridLayout;
  promoCode: string;
  appliedPromo: string | null;
  onSetPhotoCombineMode: (mode: PhotoCombineMode) => void;
  onSetPhotoGridLayout: (layout: PhotoGridLayout) => void;
  onUploadFiles: (files: FileList | null, category: PrintCategory) => void;
  onOpenDrive: (category: PrintCategory) => void;
  onEditOptions: (file: QueuedFile) => void;
  onPreviewFile: (file: QueuedFile) => void;
  onRemoveFile: (fileId: string) => void;
  onSetPromoCode: (code: string) => void;
  onApplyPromo: () => void;
  onOpenCheckout: () => void;
}

const GRID_LAYOUTS: PhotoGridLayout[] = ['Auto-fit', '2-in-1', '4-in-1', '6-in-1', '9-in-1', '16-in-1'];

export function PrintView({
  lang,
  branch,
  queuedFiles,
  photoCombineMode,
  photoGridLayout,
  promoCode,
  appliedPromo,
  onSetPhotoCombineMode,
  onSetPhotoGridLayout,
  onUploadFiles,
  onOpenDrive,
  onEditOptions,
  onPreviewFile,
  onRemoveFile,
  onSetPromoCode,
  onApplyPromo,
  onOpenCheckout,
}: PrintViewProps) {
  const t = I18N[lang];
  const bwInputRef = useRef<HTMLInputElement>(null);
  const colourInputRef = useRef<HTMLInputElement>(null);
  const [bwDrag, setBwDrag] = useState(false);

  const bwFiles = queuedFiles.filter((f) => f.category === 'bw');
  const colourFiles = queuedFiles.filter((f) => f.category === 'colour');

  const bwPages = bwFiles.reduce((acc, f) => acc + parsePageRangeCount(f.pageRange, f.pages) * f.copies, 0);
  const colourPages = colourFiles.reduce(
    (acc, f) => acc + parsePageRangeCount(f.pageRange, f.pages) * f.copies,
    0,
  );
  const bwTotal = bwFiles.reduce((acc, f) => acc + calculateFilePrice(f), 0);
  const colourTotal = colourFiles.reduce((acc, f) => acc + calculateFilePrice(f), 0);
  const subtotal = bwTotal + colourTotal;
  const discount = appliedPromo === 'KBSTUDY10' ? subtotal * 0.1 : 0;
  const grandTotal = Math.max(0, subtotal - discount);

  const renderIcon = (docType: QueuedFile['docType']) => {
    if (docType === 'pdf') return <FileType className="w-5 h-5 text-light-error dark:text-dark-error shrink-0" aria-hidden="true" />;
    if (docType === 'excel') return <FileSpreadsheet className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />;
    if (docType === 'ppt') return <Presentation className="w-5 h-5 text-light-tertiary dark:text-dark-tertiary shrink-0" aria-hidden="true" />;
    if (docType === 'image') return <ImageIcon className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />;
    return <FileText className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />;
  };

  const renderQueueItem = (file: QueuedFile) => (
    <div
      key={file.id}
      className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-3.5 flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {renderIcon(file.docType)}
          <div className="flex flex-col min-w-0">
            <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {file.name}
            </span>
            <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {parsePageRangeCount(file.pageRange, file.pages)} pages · {file.paperSize} ·{' '}
              {file.sides === 'double' ? 'Double-sided' : 'Single-sided'} · {file.copies}{' '}
              {file.copies === 1 ? 'copy' : 'copies'}
            </span>
          </div>
        </div>
        <span className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary tabular-nums shrink-0">
          {formatINR(calculateFilePrice(file))}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <button
          type="button"
          onClick={() => onEditOptions(file)}
          className="text-xs font-semibold text-light-primary dark:text-dark-primary inline-flex items-center gap-1.5 hover:underline cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Edit Print Options</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onPreviewFile(file)}
            className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1 hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => onRemoveFile(file.id)}
            aria-label={`Remove ${file.name}`}
            className="text-xs font-semibold text-light-error dark:text-dark-error inline-flex items-center gap-1 hover:opacity-80 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <input
        ref={bwInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt"
        className="hidden"
        onChange={(e) => {
          onUploadFiles(e.target.files, 'bw');
          e.target.value = '';
        }}
      />
      <input
        ref={colourInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt"
        className="hidden"
        onChange={(e) => {
          onUploadFiles(e.target.files, 'colour');
          e.target.value = '';
        }}
      />

      {/* Print Studio Title & Advisory */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[26px] md:text-[32px] leading-tight tracking-[-0.4px] font-bold text-light-on-surface dark:text-dark-on-surface">
            {t.printStudioTitle}
          </h1>
          <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.printStudioSub}
          </p>
        </div>

        <div
          className={`rounded-2xl p-3.5 flex items-start gap-2.5 text-xs leading-relaxed font-medium ${
            branch.pcOnline
              ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
              : 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
          }`}
        >
          <CloudUpload className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{branch.pcOnline ? t.pcOnlineBanner : t.pcOfflineBanner}</p>
        </div>
      </section>

      {/* Main 2-column grid on desktop: Files on left, Unified Checkout on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* 1. Black & White Printing */}
          <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                  {t.bwTitle}
                </h2>
                <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.bwPrinter}
                </p>
              </div>
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                ₹1/pg duplex
              </span>
            </header>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setBwDrag(true);
              }}
              onDragLeave={() => setBwDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setBwDrag(false);
                onUploadFiles(e.dataTransfer.files, 'bw');
              }}
              className={`rounded-xl border border-dashed p-5 flex flex-col items-center text-center gap-2.5 transition-colors ${
                bwDrag
                  ? 'border-light-primary bg-light-surface-container-low dark:bg-dark-surface-container-high'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface'
              }`}
            >
              <Upload className="w-6 h-6 text-light-primary dark:text-dark-primary" aria-hidden="true" />
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                PDF, Word, Excel, PowerPoint, or Images (up to 1 GB)
              </p>
              <div className="grid grid-cols-2 gap-2 w-full max-w-sm pt-1">
                <button
                  type="button"
                  onClick={() => bwInputRef.current?.click()}
                  className="min-h-11 px-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-primary-container cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{t.uploadBw}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDrive('bw')}
                  className="min-h-11 px-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <HardDrive className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                  <span>Drive</span>
                </button>
              </div>
            </div>

            {bwFiles.length > 0 && <div className="flex flex-col gap-2.5">{bwFiles.map(renderQueueItem)}</div>}
          </article>

          {/* 2. Colour Printing & Photo Combiner */}
          <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                  {t.colourTitle}
                </h2>
                <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.colourPrinter}
                </p>
              </div>
              <span className="text-xs font-semibold text-light-primary dark:text-dark-primary shrink-0">
                CMYK · ₹10/pg
              </span>
            </header>

            <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {t.combinePhotos}
                </span>
                <span className="text-xs font-semibold text-light-primary dark:text-dark-primary">
                  {t.upTo16}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSetPhotoCombineMode('combine')}
                  className={`min-h-10 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    photoCombineMode === 'combine'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {t.combineOnA4}
                </button>
                <button
                  type="button"
                  onClick={() => onSetPhotoCombineMode('separate')}
                  className={`min-h-10 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    photoCombineMode === 'separate'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {t.printSeparately}
                </button>
              </div>

              {photoCombineMode === 'combine' && (
                <div className="flex flex-wrap gap-1.5">
                  {GRID_LAYOUTS.map((layout) => {
                    const active = photoGridLayout === layout;
                    return (
                      <button
                        key={layout}
                        type="button"
                        onClick={() => onSetPhotoGridLayout(layout)}
                        className={`min-h-8 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        {layout}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 w-full">
              <button
                type="button"
                onClick={() => colourInputRef.current?.click()}
                className="min-h-11 px-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-primary-container cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <span>{t.uploadColour}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenDrive('colour')}
                className="min-h-11 px-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <HardDrive className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
                <span>Drive</span>
              </button>
            </div>

            {colourFiles.length > 0 && <div className="flex flex-col gap-2.5">{colourFiles.map(renderQueueItem)}</div>}
          </article>
        </div>

        {/* 3. Unified Print Checkout */}
        <section className="lg:col-span-5 lg:sticky lg:top-8">
          <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
            <header className="flex flex-col gap-1">
              <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {t.checkoutTitle}
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.checkoutSub}
              </p>
            </header>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-3 flex flex-col gap-1">
                <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Black &amp; White
                </span>
                <span className="text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {bwFiles.length} {bwFiles.length === 1 ? 'file' : 'files'} · {bwPages} pg
                </span>
                <span className="font-mono text-sm font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {formatINR(bwTotal)}
                </span>
              </div>
              <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-3 flex flex-col gap-1">
                <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Colour
                </span>
                <span className="text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {colourFiles.length} {colourFiles.length === 1 ? 'file' : 'files'} · {colourPages} pg
                </span>
                <span className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary tabular-nums">
                  {formatINR(colourTotal)}
                </span>
              </div>
            </div>

            {/* Promo Code */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => onSetPromoCode(e.target.value.toUpperCase())}
                placeholder="Promo code (e.g. KBSTUDY10)"
                aria-label="Promo code"
                className="flex-1 min-w-0 min-h-11 px-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-xs placeholder:font-body placeholder:text-light-on-surface-variant focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
              <button
                type="button"
                onClick={onApplyPromo}
                className="min-h-11 px-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold shrink-0 cursor-pointer"
              >
                {t.applyBtn}
              </button>
            </div>

            {discount > 0 && (
              <div className="flex items-center justify-between text-xs font-semibold text-light-secondary dark:text-dark-secondary">
                <span>Discount ({appliedPromo} · 10%)</span>
                <span className="font-mono tabular-nums">−{formatINR(discount)}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.totalPayable}
              </span>
              <span className="font-mono text-xl font-bold text-light-primary dark:text-dark-primary tabular-nums">
                {formatINR(grandTotal)}
              </span>
            </div>

            <footer className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={queuedFiles.length === 0}
                onClick={onOpenCheckout}
                className="w-full inline-flex items-center justify-center gap-2 min-h-12 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold transition-colors hover:bg-light-primary-container disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {queuedFiles.length === 0
                    ? 'Add files to checkout'
                    : `Pay ${formatINR(grandTotal)} via Verified UPI`}
                </span>
              </button>
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant text-center text-pretty">
                {t.checkoutFootnote}
              </p>
            </footer>
          </article>
        </section>
      </div>
    </div>
  );
}
