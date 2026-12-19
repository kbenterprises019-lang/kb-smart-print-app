import { useEffect, useRef, useState } from 'react';
import { X, Send, Bot, Headphones, Loader2, AlertCircle } from 'lucide-react';

interface AiAssistantModalProps {
  mode: 'tech' | 'support' | null;
  onClose: () => void;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const SUGGESTIONS = {
  tech: [
    'Best margin & DPI for printing Kannada PDFs?',
    'How to combine 6 photos onto one A4 sheet?',
    'Should I use double-sided for a 42-page report?',
  ],
  support: [
    'Will my order print if the shop PC is offline?',
    'How much is 42 pages B&W double-sided?',
    'How does the KBSTUDY10 discount work?',
  ],
};

export function AiAssistantModal({ mode, onClose }: AiAssistantModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mode) return;
    setMessages([
      {
        role: 'model',
        text:
          mode === 'tech'
            ? 'Ask me anything about PDF formatting, A4/A3 print setup, Kannada Unicode fonts, or document layout.'
            : 'Hello! I can help with your KB Smart Print orders, UPI verification, pricing, branch pickup QR codes, and 24/7 cloud queue questions.',
      },
    ]);
    setError(null);
    setInput('');
  }, [mode]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  if (!mode) return null;

  const isTech = mode === 'tech';

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const history = messages.filter((_, i) => i > 0);
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, message: text, history }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error || 'Could not get a response from the AI service.');
      } else {
        setMessages((prev) => [...prev, { role: 'model', text: data.reply! }]);
      }
    } catch {
      setError('Network error while contacting the AI service.');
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
        className="animate-sheet-up w-full max-w-lg h-[82vh] md:h-[640px] rounded-t-[20px] md:rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t md:border border-light-outline-variant dark:border-dark-outline-variant flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="p-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0">
              {isTech ? (
                <Bot className="w-5 h-5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
              ) : (
                <Headphones className="w-5 h-5 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {isTech ? 'AI Technical Assistant' : 'AI Customer Support'}
              </h2>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                English &amp; ಕನ್ನಡ · KB Smart Print
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'self-end bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'self-start bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {m.text}
            </div>
          ))}

          {loading && (
            <div className="self-start rounded-2xl px-4 py-2.5 bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant text-xs inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Thinking...</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container p-3 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {messages.length === 1 && !loading && (
            <div className="flex flex-wrap gap-2 pt-2">
              {SUGGESTIONS[mode].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void sendMessage(s)}
                  className="text-left text-xs font-medium px-3 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isTech ? 'Ask about layout, margins, DPI...' : 'Ask about orders, UPI, pricing...'}
            className="flex-1 min-h-11 px-3.5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Send message"
            className="w-11 h-11 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>
  );
}
