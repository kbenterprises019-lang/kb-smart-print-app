import type { ToastMessage } from '../types';
import { CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertTriangle
              : toast.tone === 'error'
                ? XCircle
                : Info;

        const toneClasses =
          toast.tone === 'success'
            ? 'bg-light-secondary text-white dark:bg-dark-secondary dark:text-dark-on-secondary'
            : toast.tone === 'warning'
              ? 'bg-light-tertiary text-white dark:bg-dark-tertiary dark:text-dark-on-tertiary'
              : toast.tone === 'error'
                ? 'bg-light-error text-white dark:bg-dark-error dark:text-dark-on-error'
                : 'bg-light-inverse-surface text-light-inverse-on-surface dark:bg-dark-inverse-surface dark:text-dark-inverse-on-surface';

        return (
          <button
            key={toast.id}
            type="button"
            onClick={() => onDismiss(toast.id)}
            className={`pointer-events-auto animate-modal-in w-full flex items-center gap-2.5 px-4 py-3 rounded-lg shadow-lg text-left text-sm font-medium transition-opacity cursor-pointer ${toneClasses}`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 leading-snug">{toast.text}</span>
          </button>
        );
      })}
    </div>
  );
}
