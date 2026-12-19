import { X, Share2, Upload, QrCode } from 'lucide-react';
import type { Branch } from '../../types';

interface WhatsappGuideModalProps {
  open: boolean;
  branch: Branch;
  onClose: () => void;
  onCopyLink: () => void;
}

export function WhatsappGuideModal({ open, branch, onClose, onCopyLink }: WhatsappGuideModalProps) {
  if (!open) return null;

  const steps = [
    {
      icon: Share2,
      title: '1. Tap Share in WhatsApp',
      body: 'Open any PDF, Word doc, or photo in WhatsApp, tap Share, and send it to KB Smart Print or save to Downloads.',
    },
    {
      icon: Upload,
      title: '2. Pick B&W or Colour',
      body: 'Upload your files in Print Studio. Combine up to 16 colour photos on one A4 sheet or set double-sided options.',
    },
    {
      icon: QrCode,
      title: '3. Pay UPI & Collect via QR',
      body: `Get your unique Order ID immediately. Scan the pickup QR at ${branch.code} (${branch.name}) to collect your printouts.`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] p-4 flex items-center justify-center"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-guide-title"
        className="animate-modal-in w-full max-w-md rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 id="wa-guide-title" className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              WhatsApp Direct Print Guide
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Print WhatsApp documents in 3 quick steps
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col gap-3">
          {steps.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container p-4 flex items-start gap-3"
            >
              <div className="w-9 h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-high flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {title}
                </span>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {body}
                </p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onCopyLink}
          className="w-full min-h-11 px-4 rounded-xl bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary text-sm font-semibold cursor-pointer"
        >
          Copy Branch Share Link
        </button>
      </section>
    </div>
  );
}
