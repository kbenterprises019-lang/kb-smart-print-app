import { useEffect, useRef, useState } from 'react';
import { X, Mic, MicOff, Copy, FileText, Trash2 } from 'lucide-react';
import { triggerDownload } from '../../utils/pdfUtils';

interface KannadaVoiceModalProps {
  open: boolean;
  onClose: () => void;
  onExportToWord: (text: string) => void;
  onNotify: (msg: string, tone?: 'default' | 'success' | 'warning') => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function KannadaVoiceModal({
  open,
  onClose,
  onExportToWord,
  onNotify,
}: KannadaVoiceModalProps) {
  const [speechLang, setSpeechLang] = useState<'kn-IN' | 'en-IN'>('kn-IN');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [supported, setSupported] = useState(true);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (!open) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, [open]);

  if (!open) return null;

  const toggleListening = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      onNotify('Speech recognition is not supported in this browser. You can type directly below.', 'warning');
      return;
    }

    const rec = new Ctor();
    rec.lang = speechLang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let full = '';
      for (let i = 0; i < ev.results.length; i++) {
        full += ev.results[i][0].transcript + ' ';
      }
      setTranscript(full.trim());
    };
    rec.onerror = (ev) => {
      onNotify(`Microphone error: ${ev.error}`, 'warning');
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const handleCopy = async () => {
    if (!transcript.trim()) return;
    try {
      await navigator.clipboard.writeText(transcript);
      onNotify('Copied Kannada text to clipboard', 'success');
    } catch {
      onNotify('Copy failed. Please select and copy manually.', 'warning');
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
        className="animate-sheet-up w-full max-w-lg rounded-t-[20px] md:rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t md:border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              Kannada Voice Typing
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Speak in ಕನ್ನಡ or English to create print-ready text
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice typing"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSpeechLang('kn-IN')}
            className={`min-h-10 rounded-xl text-xs font-semibold cursor-pointer ${
              speechLang === 'kn-IN'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            ಕನ್ನಡ (kn-IN)
          </button>
          <button
            type="button"
            onClick={() => setSpeechLang('en-IN')}
            className={`min-h-10 rounded-xl text-xs font-semibold cursor-pointer ${
              speechLang === 'en-IN'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            English (en-IN)
          </button>
        </div>

        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={6}
          placeholder="Tap the microphone button and speak in ಕನ್ನಡ or type directly here..."
          className="w-full p-3.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed focus:outline-none focus:ring-2 focus:ring-light-primary"
        />

        {!supported && (
          <p className="text-xs text-light-tertiary dark:text-dark-tertiary">
            Voice recognition requires Chrome/Edge/Safari with microphone access. Typing works anytime.
          </p>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={toggleListening}
            className={`w-full min-h-12 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
              listening
                ? 'bg-light-error text-white dark:bg-dark-error dark:text-dark-on-error'
                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
            <span>{listening ? 'Stop Listening' : 'Start Voice Typing'}</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={!transcript.trim()}
              onClick={handleCopy}
              className="min-h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              disabled={!transcript.trim()}
              onClick={() => {
                triggerDownload(new Blob([transcript], { type: 'text/plain;charset=utf-8' }), 'Kannada_Voice_Note.txt');
                onNotify('Saved voice note as TXT', 'success');
              }}
              className="min-h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="hidden" aria-hidden="true" />
              <span>Export TXT</span>
            </button>
            <button
              type="button"
              disabled={!transcript.trim()}
              onClick={() => {
                onExportToWord(transcript);
                onClose();
              }}
              className="min-h-10 rounded-xl bg-light-secondary dark:bg-dark-secondary text-white dark:text-dark-on-secondary text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open in Word</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
