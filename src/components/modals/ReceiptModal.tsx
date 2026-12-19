import { X, Download, CheckCircle2 } from 'lucide-react';
import type { PrintOrder } from '../../types';
import { formatINR } from '../../utils/pricing';
import { triggerDownload } from '../../utils/pdfUtils';

interface ReceiptModalProps {
  order: PrintOrder | null;
  onClose: () => void;
}

export function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  if (!order) return null;

  const handleDownloadReceipt = () => {
    const lines = [
      'KB SMART PRINT — OFFICIAL RECEIPT',
      '==================================',
      `Order ID: ${order.id}`,
      `Branch: ${order.branchCode}`,
      `Date: ${order.createdAt}`,
      `UPI Reference: ${order.upiRef}`,
      `Status: ${order.status.toUpperCase()}`,
      '',
      'ITEMS:',
      ...order.items.map(
        (it) =>
          `- ${it.name} (${it.category === 'bw' ? 'B&W' : 'Colour'}, ${it.paperSize}, ${it.sides}, ${it.pages}p x ${it.copies}) : ${formatINR(it.price)}`,
      ),
      '',
      order.discountApplied > 0 ? `Discount: -${formatINR(order.discountApplied)}` : '',
      `TOTAL PAID: ${formatINR(order.amount)}`,
      '',
      'Files auto-delete 24 hours after pickup confirmation.',
    ].filter(Boolean);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, `${order.id}_Receipt.txt`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] p-4 flex items-center justify-center"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        className="animate-modal-in w-full max-w-md rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 id="receipt-title" className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              Order Receipt
            </h2>
            <span className="font-mono text-xs font-semibold text-light-primary dark:text-dark-primary">
              {order.id}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-light-secondary dark:text-dark-secondary">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            UPI Verified
          </span>
          <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {order.upiRef}
          </span>
        </div>

        <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-sm">
          {order.items.map((item, idx) => (
            <div key={`${item.name}-${idx}`} className="py-2.5 flex items-start justify-between gap-3">
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {item.name}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.category === 'bw' ? 'B&W' : 'CMYK Colour'} · {item.paperSize} ·{' '}
                  {item.sides === 'double' ? 'Double-sided' : 'Single-sided'} · {item.pages} pg × {item.copies}
                </span>
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums shrink-0">
                {formatINR(item.price)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5">
          {order.discountApplied > 0 && (
            <div className="flex items-center justify-between text-xs text-light-secondary dark:text-dark-secondary font-semibold">
              <span>Promo Discount</span>
              <span className="font-mono tabular-nums">−{formatINR(order.discountApplied)}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              Total Paid
            </span>
            <span className="font-mono text-xl font-bold text-light-primary dark:text-dark-primary tabular-nums">
              {formatINR(order.amount)}
            </span>
          </div>
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {order.branchCode} · {order.createdAt}
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadReceipt}
          className="w-full min-h-11 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download Receipt</span>
        </button>
      </section>
    </div>
  );
}
