import { X, Power, ArrowRight, ShieldCheck } from 'lucide-react';
import type { Branch, OrderStatus, PrintOrder } from '../../types';
import { formatINR } from '../../utils/pricing';

interface StaffAdminModalProps {
  open: boolean;
  branch: Branch;
  orders: PrintOrder[];
  onClose: () => void;
  onToggleBranchPc: (branchId: string) => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  queued: 'printing',
  printing: 'ready',
  ready: 'completed',
  completed: null,
};

const NEXT_LABEL: Record<OrderStatus, string> = {
  queued: 'Start Printing',
  printing: 'Mark Ready',
  ready: 'Mark Picked Up',
  completed: 'Completed',
};

export function StaffAdminModal({
  open,
  branch,
  orders,
  onClose,
  onToggleBranchPc,
  onAdvanceOrderStatus,
}: StaffAdminModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] p-4 flex items-center justify-center"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-title"
        className="animate-modal-in w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
            <div>
              <h2 id="staff-title" className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                Branch Counter Console
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {branch.code} · {branch.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close staff console"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container p-4 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Shop Counter PC Status
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {branch.pcOnline
                ? 'Online — auto-printing incoming UPI orders'
                : 'Offline — orders wait safely in 24/7 Cloud Queue'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleBranchPc(branch.id)}
            className={`min-h-10 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              branch.pcOnline
                ? 'bg-light-secondary text-white dark:bg-dark-secondary dark:text-dark-on-secondary'
                : 'bg-light-tertiary text-white dark:bg-dark-tertiary dark:text-dark-on-tertiary'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{branch.pcOnline ? 'Set Offline' : 'Go Online'}</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Active &amp; Recent Queue ({orders.length})
          </span>
          <div className="flex flex-col gap-2">
            {orders.map((order) => {
              const next = NEXT_STATUS[order.status];
              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                      {order.id} · {formatINR(order.amount)}
                    </span>
                    <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {order.filesSummary}
                    </span>
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                      Status: {order.status}
                    </span>
                  </div>
                  {next ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceOrderStatus(order.id, next)}
                      className="min-h-9 px-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>{NEXT_LABEL[order.status]}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      Done
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
