import { useRef } from 'react';
import {
  CloudCheck,
  Clock,
  Upload,
  ScanLine,
  HardDrive,
  FileText,
  FileSpreadsheet,
  Presentation,
  FileType,
  Tag,
} from 'lucide-react';
import type { Branch, CloudDocument, Language, ToolId } from '../../types';
import { I18N } from '../../data/i18n';

interface HomeViewProps {
  lang: Language;
  branch: Branch;
  documents: CloudDocument[];
  onUploadFiles: (files: FileList | null) => void;
  onScanDoc: () => void;
  onOpenDrive: () => void;
  onOpenTool: (tool: ToolId, doc?: CloudDocument) => void;
  onSendDocToPrint: (doc: CloudDocument) => void;
  onViewAllDocs: () => void;
  onApplyPromoFromHome: (code: string) => void;
}

export function HomeView({
  lang,
  branch,
  documents,
  onUploadFiles,
  onScanDoc,
  onOpenDrive,
  onOpenTool,
  onSendDocToPrint,
  onViewAllDocs,
  onApplyPromoFromHome,
}: HomeViewProps) {
  const t = I18N[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const recentDocs = documents.slice(0, 3);

  const docIcon = (docType: CloudDocument['docType']) => {
    if (docType === 'pdf') return <FileType className="w-5 h-5 text-light-error dark:text-dark-error shrink-0" aria-hidden="true" />;
    if (docType === 'excel') return <FileSpreadsheet className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />;
    if (docType === 'ppt') return <Presentation className="w-5 h-5 text-light-tertiary dark:text-dark-tertiary shrink-0" aria-hidden="true" />;
    return <FileText className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />;
  };

  return (
    <div className="flex flex-col gap-6">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt"
        className="hidden"
        onChange={(e) => {
          onUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Branch & 24/7 Cloud Queue Banner + Hero */}
      <section aria-label="Branch queue status" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            role="status"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-semibold"
          >
            <CloudCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.queueBadge}</span>
          </span>

          <span
            role="status"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
              branch.pcOnline
                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                : 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{branch.pcOnline ? t.pcOnline : t.pcOffline}</span>
          </span>
        </div>

        {/* Hero Print Studio Card */}
        <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 md:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <header className="flex flex-col gap-2 max-w-xl">
            <h1 className="font-display text-[26px] md:text-[34px] leading-[32px] md:leading-[40px] tracking-[-0.4px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {t.heroTitle}
            </h1>
            <p className="font-body text-sm md:text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {t.heroDesc}
            </p>
          </header>

          <footer className="flex flex-col gap-2.5 lg:w-80 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-12 px-4 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold transition-colors hover:bg-light-primary-container active:scale-[0.98] cursor-pointer"
            >
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.ctaUpload}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onScanDoc}
                className="w-full inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                <ScanLine className="w-4 h-4 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
                <span className="truncate">{t.ctaScan}</span>
              </button>

              <button
                type="button"
                onClick={onOpenDrive}
                className="w-full inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                <HardDrive className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
                <span className="truncate">{t.ctaDrive}</span>
              </button>
            </div>
          </footer>
        </article>
      </section>

      {/* Built-in Document Suite */}
      <section aria-label="Built-in document suite" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {t.suiteTitle}
          </h2>
          <span className="text-xs font-semibold text-light-secondary dark:text-dark-secondary">
            {t.freeTag}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
          <button
            type="button"
            onClick={() => onOpenTool('pdf-editor')}
            className="h-full text-left rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-2 transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <FileType className="w-5 h-5 text-light-error dark:text-dark-error shrink-0" aria-hidden="true" />
              <h3 className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                PDF Studio
              </h3>
            </div>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Read, annotate, merge, split &amp; compress.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('word-editor')}
            className="h-full text-left rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-2 transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <h3 className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Word Editor
              </h3>
            </div>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Create &amp; edit DOCX with Kannada Unicode.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('excel-editor')}
            className="h-full text-left rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-2 transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <h3 className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Excel Sheets
              </h3>
            </div>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Edit XLSX cells, formulas &amp; multi-sheet.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('ppt-editor')}
            className="h-full text-left rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-2 transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Presentation className="w-5 h-5 text-light-tertiary dark:text-dark-tertiary shrink-0" aria-hidden="true" />
              <h3 className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                PowerPoint
              </h3>
            </div>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Edit slides, present &amp; export to PDF.
            </p>
          </button>
        </div>
      </section>

      {/* Recent Documents & Shop Offers side-by-side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section aria-label="Recent documents" className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {t.recentTitle}
            </h2>
            <button
              type="button"
              onClick={onViewAllDocs}
              className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
            {recentDocs.map((doc) => {
              const editorId: ToolId =
                doc.docType === 'word'
                  ? 'word-editor'
                  : doc.docType === 'excel'
                    ? 'excel-editor'
                    : doc.docType === 'ppt'
                      ? 'ppt-editor'
                      : 'pdf-editor';
              return (
                <div
                  key={doc.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenTool(editorId, doc)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    {docIcon(doc.docType)}
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {doc.name}
                      </span>
                      <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {doc.subtitle}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSendDocToPrint(doc)}
                    aria-label={`Send ${doc.name} to Print Studio`}
                    className="inline-flex items-center justify-center min-h-9 px-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary text-xs font-semibold hover:bg-light-surface-container transition-colors shrink-0 cursor-pointer"
                  >
                    {t.printBtn}
                  </button>
                </div>
              );
            })}
          </article>
        </section>

        {/* Shop Offers & Discounts */}
        <section aria-label="Shop promotions" className="lg:col-span-5 flex flex-col gap-3">
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {t.offersTitle}
          </h2>

          <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-light-primary dark:text-dark-primary">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>10% off · 100+ sheets</span>
              </span>
              <span className="font-mono text-xs font-bold text-light-on-surface dark:text-dark-on-surface bg-light-surface-container-low dark:bg-dark-surface-container-high px-2.5 py-1 rounded-md">
                KBSTUDY10
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <h3 className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Bulk Academic &amp; Project Reports
              </h3>
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                Printed on Canon imageRUNNER ADVANCE 6575 III. Tap below to apply at checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onApplyPromoFromHome('KBSTUDY10')}
              className="self-start min-h-9 px-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary text-xs font-semibold hover:bg-light-surface-container transition-colors cursor-pointer"
            >
              Use Code in Print Studio
            </button>
          </article>
        </section>
      </div>
    </div>
  );
}
