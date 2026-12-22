import { X, ExternalLink } from 'lucide-react';
import type { Branch } from '../../types';

interface UpiPaymentModalProps {
  open: boolean;
  amount: number;
  branch: Branch;
  fileCount: number;
  onClose: () => void;
  onOpenLiveCheckout: () => void;
}

export function UpiPaymentModal({ open, onClose, onOpenLiveCheckout }: UpiPaymentModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/50 p-4 flex items-center justify-center" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="live-checkout-title"
        className="w-full max-w-md rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 space-y-4"
        onClick={e => e.stopPropagation()}>
        <header className="flex justify-between items-center">
          <h2 id="live-checkout-title" className="text-xl font-bold">Official print checkout</h2>
          <button type="button" aria-label="Close" onClick={onClose}><X /></button>
        </header>
        <p className="text-sm">Payments and real print jobs are handled by the existing KB Smart Print website. Upload your files there, check the final price, and pay only on that website.</p>
        <p className="text-xs">This preview does not transfer local files or take payment. No order has been placed yet.</p>
        <button type="button" onClick={onOpenLiveCheckout}
          className="w-full min-h-12 rounded-xl bg-light-primary text-white font-semibold flex items-center justify-center gap-2">
          Open live print studio <ExternalLink size={16} />
        </button>
      </section>
    </div>
  );
}
