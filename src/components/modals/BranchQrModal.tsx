import { useState } from 'react';
import { X, CloudCheck, Share2, ArrowLeftRight, Check, MapPin } from 'lucide-react';
import type { Branch, Language } from '../../types';
import { QrCodeGraphic } from '../QrCodeGraphic';

interface BranchQrModalProps {
  open: boolean;
  onClose: () => void;
  branch: Branch;
  branches: Branch[];
  onSelectBranch: (branchId: string) => void;
  onNotify: (msg: string, tone?: 'default' | 'success') => void;
  lang: Language;
  customTitle?: string;
  customCode?: string;
  customSubtitle?: string;
}

export function BranchQrModal({
  open,
  onClose,
  branch,
  branches,
  onSelectBranch,
  onNotify,
  lang,
  customTitle,
  customCode,
  customSubtitle,
}: BranchQrModalProps) {
  const [showSwitch, setShowSwitch] = useState(false);

  if (!open) return null;

  const displayTitle = customTitle || (lang === 'kn' ? 'ಶಾಖೆ ಮತ್ತು ಪಿಕಪ್ QR' : 'Branch & Pickup QR');
  const displaySub =
    customSubtitle || `${branch.code} · KB Smart Print — ${lang === 'kn' ? branch.nameKn : branch.name}`;
  const qrCodeValue = customCode || branch.queueCode;

  const handleShareWhatsApp = async () => {
    const shareText = customCode
      ? `KB Smart Print Pickup Code: ${customCode} at ${branch.code} (${branch.name}) — https://${branch.domain}`
      : `Print your files at KB Smart Print (${branch.name} · ${branch.code}): https://${branch.domain}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'KB Smart Print', text: shareText });
        return;
      } catch {
        // User cancelled or share unavailable — copy to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      onNotify(lang === 'kn' ? 'ಲಿಂಕ್ ಕಾಪಿ ಮಾಡಲಾಗಿದೆ!' : 'Branch link copied for WhatsApp sharing!', 'success');
    } catch {
      onNotify(shareText, 'default');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] p-4 flex items-center justify-center"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
        className="animate-modal-in w-full max-w-md rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h2
              id="qr-modal-title"
              className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              {displayTitle}
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {displaySub}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        {!showSwitch ? (
          <>
            {/* QR Code Frame */}
            <div className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col items-center gap-4 text-center">
              <QrCodeGraphic value={`https://${branch.domain}?code=${qrCodeValue}`} size={160} />
              <div className="flex flex-col gap-1">
                <span className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary tabular-nums">
                  {qrCodeValue}
                </span>
                <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
                  {customCode
                    ? 'Show this code at the shop counter to verify payment and collect your printed documents.'
                    : 'Scan at the shop counter to release queued prints or open this branch on another phone.'}
                </p>
              </div>
            </div>

            {/* Branch Details */}
            <div className="rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                <CloudCheck className="w-4 h-4 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
                <span>24/7 Cloud Queue Active</span>
              </div>
              <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {branch.domain}
              </span>
            </div>

            {/* Actions */}
            <footer className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="w-full min-h-11 px-4 rounded-xl bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>{customCode ? 'Share Pickup Code' : 'Share Branch Link on WhatsApp'}</span>
              </button>
              {!customCode && (
                <button
                  type="button"
                  onClick={() => setShowSwitch(true)}
                  className="w-full min-h-11 px-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                  <span>Switch Branch</span>
                </button>
              )}
            </footer>
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Select your preferred KB Smart Print branch:
            </p>
            <div className="flex flex-col gap-2">
              {branches.map((b) => {
                const selected = b.id === branch.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      onSelectBranch(b.id);
                      setShowSwitch(false);
                      onNotify(`Switched to ${b.code} · ${b.name}`, 'success');
                    }}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-light-surface-container dark:bg-dark-surface-container-high border-light-primary dark:border-dark-primary'
                        : 'bg-light-surface dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-light-primary dark:text-dark-primary mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {b.code} · {lang === 'kn' ? b.nameKn : b.name}
                        </span>
                        <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {b.address} · {b.pcOnline ? 'PC Online' : 'Cloud Queue 24/7'}
                        </span>
                      </div>
                    </div>
                    {selected && <Check className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowSwitch(false)}
              className="w-full min-h-11 mt-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold cursor-pointer"
            >
              Back to QR Code
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
