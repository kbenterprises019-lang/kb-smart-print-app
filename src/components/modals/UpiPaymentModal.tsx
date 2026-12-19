import { useState } from 'react';
import { X, ShieldCheck, CheckCircle2, Smartphone, Loader2 } from 'lucide-react';
import type { Branch } from '../../types';
import { formatINR } from '../../utils/pricing';
import { QrCodeGraphic } from '../QrCodeGraphic';

interface UpiPaymentModalProps {
  open: boolean;
  amount: number;
  branch: Branch;
  fileCount: number;
  onClose: () => void;
  onConfirmPaid: (upiApp: string) => void;
}

const UPI_APPS = ['GPay', 'PhonePe', 'Paytm', 'BHIM UPI'];

export function UpiPaymentModal({
  open,
  amount,
  branch,
  fileCount,
  onClose,
  onConfirmPaid,
}: UpiPaymentModalProps) {
  const [selectedApp, setSelectedApp] = useState('GPay');
  const [verifying, setVerifying] = useState(false);

  if (!open) return null;

  const upiString = `upi://pay?pa=kbsmartprint@okaxis&pn=KB+Smart+Print&am=${amount.toFixed(2)}&cu=INR&tn=${branch.code}`;

  const handleVerify = () => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      onConfirmPaid(selectedApp);
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] p-4 flex items-center justify-center"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="upi-modal-title"
        className="animate-modal-in w-full max-w-md rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2
              id="upi-modal-title"
              className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface"
            >
              Verified UPI Checkout
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {fileCount} {fileCount === 1 ? 'file' : 'files'} · {branch.code} · {branch.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col items-center gap-3">
          <QrCodeGraphic value={upiString} size={148} />
          <div className="flex flex-col items-center gap-0.5">
            <span className="font-mono text-2xl font-bold text-light-primary dark:text-dark-primary tabular-nums">
              {formatINR(amount)}
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Scan with any UPI app or tap below
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            Choose UPI App
          </span>
          <div className="grid grid-cols-2 gap-2">
            {UPI_APPS.map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => setSelectedApp(app)}
                className={`min-h-10 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  selectedApp === app
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {app}
              </button>
            ))}
          </div>
        </div>

        <footer className="flex flex-col gap-2">
          <button
            type="button"
            disabled={verifying}
            onClick={handleVerify}
            className="w-full min-h-12 px-4 rounded-xl bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-70 cursor-pointer"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Verifying {selectedApp} payment...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Confirm &amp; Place Print Order</span>
              </>
            )}
          </button>
          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
            <span>Demo checkout — no real money is debited.</span>
          </p>
        </footer>
      </section>
    </div>
  );
}
