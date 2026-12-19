import { useRef, useState } from 'react';
import { X, Upload, Copy, Loader2, AlertCircle, ScanText, FileText } from 'lucide-react';

interface OcrModalProps {
  open: boolean;
  onClose: () => void;
  onOpenInWord: (text: string) => void;
  onNotify: (msg: string, tone?: 'default' | 'success' | 'warning') => void;
}

export function OcrModal({ open, onClose, onOpenInWord, onNotify }: OcrModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreview(reader.result);
        setText('');
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const runOcr = async () => {
    if (!preview) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: preview, languageHint: 'English and Kannada' }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || data.error) {
        setError(data.error || 'OCR failed.');
      } else {
        setText(data.text || '');
        if (!data.text) onNotify('No readable text detected in this image.', 'warning');
      }
    } catch {
      setError('Network error while contacting OCR service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] flex flex-col justify-end md:items-center md:justify-center md:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="animate-sheet-up w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-[20px] md:rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t md:border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              Image Text Copy &amp; OCR
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Extract English &amp; ಕನ್ನಡ text from document photos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close OCR"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {!preview ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-8 flex flex-col items-center gap-2 hover:bg-light-surface-container-low cursor-pointer"
          >
            <Upload className="w-6 h-6 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
            <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Upload Photo to Extract Text
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              JPG, PNG, or WebP supported
            </span>
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            <img
              src={preview}
              alt="Uploaded document for OCR"
              referrerPolicy="no-referrer"
              className="max-h-48 w-full object-contain rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="min-h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold cursor-pointer"
              >
                Change Image
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void runOcr()}
                className="min-h-10 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <ScanText className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{loading ? 'Extracting...' : 'Extract Text'}</span>
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container p-3 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {text && (
          <div className="flex flex-col gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              className="w-full p-3 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text);
                    onNotify('Extracted text copied!', 'success');
                  } catch {
                    onNotify('Copy failed', 'warning');
                  }
                }}
                className="min-h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Text</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenInWord(text);
                  onClose();
                }}
                className="min-h-10 rounded-xl bg-light-secondary dark:bg-dark-secondary text-white dark:text-dark-on-secondary text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open in Word</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
