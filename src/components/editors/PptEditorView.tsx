import { useState } from 'react';
import { ArrowLeft, Printer, Save, Play, Plus, Trash2, X } from 'lucide-react';
import type { CloudDocument } from '../../types';

interface PptEditorViewProps {
  doc: CloudDocument;
  onBack: () => void;
  onSaveSlides: (
    docId: string,
    slides: Array<{ id: string; title: string; body: string; accent: string }>,
  ) => void;
  onSendToPrint: (doc: CloudDocument) => void;
  onNotify: (msg: string, tone?: 'default' | 'success') => void;
}

const ACCENTS = ['#0037B0', '#006C4A', '#7F2500', '#1D4ED8', '#0B1C30'];

export function PptEditorView({
  doc,
  onBack,
  onSaveSlides,
  onSendToPrint,
  onNotify,
}: PptEditorViewProps) {
  const [slides, setSlides] = useState(
    doc.slides || [
      { id: 's1', title: 'KB Smart Print', body: '24/7 Cloud Queue & Built-in Editors.', accent: '#0037B0' },
      { id: 's2', title: 'Fast Counter Pickup', body: 'Pay once via UPI and scan your QR.', accent: '#006C4A' },
    ],
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [presenting, setPresenting] = useState(false);

  const current = slides[activeIdx] || slides[0];

  const updateCurrent = (patch: Partial<typeof current>) => {
    setSlides((prev) => prev.map((s, i) => (i === activeIdx ? { ...s, ...patch } : s)));
  };

  const addSlide = () => {
    const next = {
      id: `s-${Date.now()}`,
      title: `Slide ${slides.length + 1}`,
      body: 'Add your key points here...',
      accent: ACCENTS[slides.length % ACCENTS.length],
    };
    setSlides((prev) => [...prev, next]);
    setActiveIdx(slides.length);
  };

  const deleteSlide = () => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== activeIdx));
    setActiveIdx((i) => Math.max(0, i - 1));
  };

  if (presenting && current) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8 text-white cursor-pointer"
        style={{ backgroundColor: current.accent }}
        onClick={() => {
          if (activeIdx < slides.length - 1) setActiveIdx((i) => i + 1);
          else setPresenting(false);
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPresenting(false);
          }}
          aria-label="Exit presentation"
          className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
        <div className="max-w-3xl text-center flex flex-col gap-5">
          <h1 className="font-display text-4xl md:text-5xl font-bold text-balance">{current.title}</h1>
          <p className="font-body text-lg md:text-2xl opacity-90 text-pretty leading-relaxed">{current.body}</p>
          <span className="font-mono text-xs opacity-70 pt-6">
            {activeIdx + 1} / {slides.length} · Tap anywhere for next slide
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-light-surface-container-low dark:bg-dark-surface flex flex-col">
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-3 md:px-6 py-2.5">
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
              <span className="text-[11px] md:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Slide {activeIdx + 1} of {slides.length}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPresenting(true)}
              className="min-h-9 px-3 rounded-lg bg-light-secondary dark:bg-dark-secondary text-white dark:text-dark-on-secondary text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Present</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveSlides(doc.id, slides);
                onNotify('Presentation saved to KB Cloud', 'success');
              }}
              className="min-h-9 px-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Save</span>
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
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Slide List */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-2 overflow-x-auto pb-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-w-[140px] lg:min-w-0 rounded-xl p-3 text-left border transition-all cursor-pointer shrink-0 ${
                idx === activeIdx
                  ? 'border-light-primary dark:border-dark-primary ring-2 ring-light-primary/20 bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low opacity-80 hover:opacity-100'
              }`}
            >
              <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Slide {idx + 1}
              </span>
              <div className="font-title text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate mt-0.5">
                {s.title}
              </div>
            </button>
          ))}
          <button
            type="button"
            onClick={addSlide}
            className="min-w-[110px] lg:min-w-0 min-h-11 rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Slide</span>
          </button>
        </aside>

        {/* Slide Stage */}
        {current && (
          <section className="lg:col-span-9 flex flex-col gap-4">
            <div
              className="aspect-[16/9] w-full rounded-2xl p-6 md:p-12 text-white flex flex-col justify-center gap-4 shadow-md transition-colors"
              style={{ backgroundColor: current.accent }}
            >
              <input
                type="text"
                value={current.title}
                onChange={(e) => updateCurrent({ title: e.target.value })}
                aria-label="Slide title"
                className="bg-transparent font-display text-2xl md:text-4xl font-bold text-white placeholder:text-white/60 focus:outline-none border-b border-white/20 pb-2"
              />
              <textarea
                value={current.body}
                onChange={(e) => updateCurrent({ body: e.target.value })}
                aria-label="Slide body"
                rows={4}
                className="bg-transparent font-body text-sm md:text-lg text-white/95 placeholder:text-white/60 focus:outline-none resize-none leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-3.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Theme Color
                </span>
                <div className="flex gap-1.5">
                  {ACCENTS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set slide color ${hex}`}
                      onClick={() => updateCurrent({ accent: hex })}
                      className={`w-6 h-6 rounded-full cursor-pointer ${
                        current.accent === hex ? 'ring-2 ring-offset-2 ring-light-primary' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={slides.length <= 1}
                onClick={deleteSlide}
                className="text-xs font-semibold text-light-error dark:text-dark-error inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete Slide</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
