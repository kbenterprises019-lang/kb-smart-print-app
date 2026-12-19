import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Printer,
  Save,
  Download,
  Bold,
  Italic,
  Underline,
  List,
  Heading2,
  AlignLeft,
  AlignCenter,
} from 'lucide-react';
import type { CloudDocument } from '../../types';
import { triggerDownload } from '../../utils/pdfUtils';

interface WordEditorViewProps {
  doc: CloudDocument;
  onBack: () => void;
  onSaveHtml: (docId: string, html: string) => void;
  onOpenExport: (docName: string, onDownload: () => void) => void;
  onSendToPrint: (doc: CloudDocument) => void;
  onNotify: (msg: string, tone?: 'default' | 'success') => void;
}

const KANNADA_SNIPPETS = ['ನಮಸ್ಕಾರ', 'ವಿಷಯ:', 'ಗೌರವಾನ್ವಿತರಿಗೆ,', 'ಧನ್ಯವಾದಗಳು', 'ಬೆಂಗಳೂರು'];

export function WordEditorView({
  doc,
  onBack,
  onSaveHtml,
  onOpenExport,
  onSendToPrint,
  onNotify,
}: WordEditorViewProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [wordCount, setWordCount] = useState(42);

  const exec = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
    updateCount();
  };

  const updateCount = () => {
    const text = editorRef.current?.innerText || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    setWordCount(words);
  };

  const getHtml = () => editorRef.current?.innerHTML || doc.wordHtml || '';

  const handleSave = () => {
    onSaveHtml(doc.id, getHtml());
    onNotify('Word document saved to KB Cloud', 'success');
  };

  const handleDownload = () => {
    const content = `<!doctype html><html><head><meta charset="utf-8"><title>${doc.name}</title><style>body{font-family:'Noto Sans Kannada',sans-serif;max-width:720px;margin:40px auto;line-height:1.6;padding:0 20px;}</style></head><body>${getHtml()}</body></html>`;
    triggerDownload(new Blob([content], { type: 'text/html;charset=utf-8' }), `${doc.name.replace(/\.docx?$/i, '')}.html`);
    onNotify('Document exported for print / Word', 'success');
  };

  const insertKannada = (phrase: string) => {
    editorRef.current?.focus();
    document.execCommand('insertText', false, `${phrase} `);
    updateCount();
  };

  return (
    <div className="min-h-screen w-full bg-light-surface-container-low dark:bg-dark-surface flex flex-col">
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-3 md:px-6 py-2.5 flex flex-col gap-2">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-[15px] md:text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {doc.name}
              </h1>
              <span className="text-[11px] md:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {wordCount} words · Kannada Unicode Ready
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSave}
              className="min-h-9 px-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Save</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenExport(doc.name, handleDownload)}
              aria-label="Export Word doc"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSendToPrint(doc)}
              className="min-h-9 px-3.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Formatting Toolbar */}
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto">
          <div className="flex items-center gap-1">
            {[
              { icon: Bold, label: 'Bold', action: () => exec('bold') },
              { icon: Italic, label: 'Italic', action: () => exec('italic') },
              { icon: Underline, label: 'Underline', action: () => exec('underline') },
              { icon: Heading2, label: 'Heading', action: () => exec('formatBlock', 'H2') },
              { icon: List, label: 'Bullet List', action: () => exec('insertUnorderedList') },
              { icon: AlignLeft, label: 'Align Left', action: () => exec('justifyLeft') },
              { icon: AlignCenter, label: 'Align Center', action: () => exec('justifyCenter') },
            ].map(({ icon: Icon, label, action }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={action}
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high shrink-0 cursor-pointer"
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {KANNADA_SNIPPETS.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => insertKannada(phrase)}
                className="px-2.5 py-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                {phrase}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={updateCount}
          dangerouslySetInnerHTML={{
            __html:
              doc.wordHtml ||
              '<h2>Untitled Document</h2><p>Start typing here in English or ಕನ್ನಡ Unicode...</p>',
          }}
          className="min-h-[65vh] w-full rounded-xl bg-white text-[#0B1C30] border border-light-outline-variant p-6 md:p-10 shadow-sm focus:outline-none focus:ring-2 focus:ring-light-primary text-sm md:text-[15px] leading-relaxed [&_h2]:font-headline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mb-3 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3"
        />
      </main>
    </div>
  );
}
