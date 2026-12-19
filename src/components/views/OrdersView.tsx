import { useMemo, useState } from 'react';
import { Search, CloudUpload, CheckCircle2, QrCode, Printer } from 'lucide-react';
import type { Language, PrintOrder } from '../../types';
import { I18N } from '../../data/i18n';
import { formatINR } from '../../utils/pricing';

interface OrdersViewProps {
  lang: Language;
  orders: PrintOrder[];
  onShowQr: (order: PrintOrder) => void;
  onShowReceipt: (order: PrintOrder) => void;
}

export function OrdersView({ lang, orders, onShowQr, onShowReceipt }: OrdersViewProps) {
  const t = I18N[lang];
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'completed').length;
    const completed = orders.filter((o) => o.status === 'completed').length;
    return { all: orders.length, active, completed };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const okFilter =
        filter === 'all' ||
        (filter === 'active' ? order.status !== 'completed' : order.status === 'completed');
      const okQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.filesSummary.toLowerCase().includes(q) ||
        order.branchCode.toLowerCase().includes(q);
      return okFilter && okQuery;
    });
  }, [orders, filter, query]);

  const renderStatusLabel = (status: PrintOrder['status']) => {
    if (status === 'ready') {
      return (
        <span
          role="status"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-semibold shrink-0"
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ready for Pickup</span>
        </span>
      );
    }
    if (status === 'printing') {
      return (
        <span
          role="status"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary text-xs font-semibold shrink-0"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Printing</span>
        </span>
      );
    }
    if (status === 'completed') {
      return (
        <span className="px-2.5 py-1 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs font-semibold shrink-0">
          Picked Up
        </span>
      );
    }
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container text-xs font-semibold shrink-0"
      >
        <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Queued in Cloud</span>
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[26px] md:text-[32px] leading-tight tracking-[-0.4px] font-bold text-light-on-surface dark:text-dark-on-surface">
            {t.ordersTitle}
          </h1>
          <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.ordersSub}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchOrdersPlaceholder}
              aria-label="Search orders by Order ID"
              className="w-full min-h-11 pl-10 pr-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>

          <div className="flex gap-2 shrink-0" role="tablist" aria-label="Filter orders">
            {([
              { id: 'all', label: `All (${counts.all})` },
              { id: 'active', label: `Active (${counts.active})` },
              { id: 'completed', label: `Completed (${counts.completed})` },
            ] as const).map((tab) => {
              const selected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-10 px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-10 text-center flex flex-col items-center gap-2">
          <p className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            No matching print orders
          </p>
          <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Try clearing your search filter or place a new order in Print Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {filteredOrders.map((order) => {
            const stepIndex =
              order.status === 'completed'
                ? 4
                : order.status === 'ready'
                  ? 4
                  : order.status === 'printing'
                    ? 3
                    : 3;

            return (
              <article
                key={order.id}
                className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3.5">
                  <header className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        order.status === 'completed'
                          ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {order.id}
                    </span>
                    {renderStatusLabel(order.status)}
                  </header>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {order.filesSummary}
                      </span>
                      <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {order.totalPages} {order.totalPages === 1 ? 'page' : 'pages'} · {order.categoryLabel} ·{' '}
                        {order.branchCode} · {order.createdAt}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                      {formatINR(order.amount)}
                    </span>
                  </div>

                  {order.status === 'queued' || order.status === 'printing' ? (
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {['Uploaded', 'UPI Paid', order.status === 'printing' ? 'Printing' : 'Queued', 'Ready'].map(
                        (label, idx) => {
                          const done = idx < 2;
                          const active = idx === stepIndex - 1;
                          return (
                            <div key={label} className="flex flex-col gap-1.5">
                              <div
                                className={`h-1.5 rounded-full ${
                                  done
                                    ? 'bg-light-secondary dark:bg-dark-secondary'
                                    : active
                                      ? 'bg-light-primary dark:bg-dark-primary'
                                      : 'bg-light-surface-variant dark:bg-dark-surface-variant'
                                }`}
                              />
                              <span
                                className={`text-[11px] font-semibold ${
                                  active
                                    ? 'text-light-primary dark:text-dark-primary'
                                    : done
                                      ? 'text-light-on-surface dark:text-dark-on-surface'
                                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                }`}
                              >
                                {label}
                              </span>
                            </div>
                          );
                        },
                      )}
                    </div>
                  ) : null}
                </div>

                {order.status !== 'completed' ? (
                  <footer className={`grid gap-2 ${order.status === 'ready' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {order.status === 'ready' ? (
                      <button
                        type="button"
                        onClick={() => onShowQr(order)}
                        className="w-full min-h-11 px-4 rounded-xl bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                        <span>Show Counter Code</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onShowQr(order)}
                          className="min-h-11 px-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-light-primary-container cursor-pointer"
                        >
                          <QrCode className="w-4 h-4" aria-hidden="true" />
                          <span>Pickup QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onShowReceipt(order)}
                          className="min-h-11 px-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold inline-flex items-center justify-center cursor-pointer"
                        >
                          View Receipt
                        </button>
                      </>
                    )}
                  </footer>
                ) : (
                  <footer className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onShowReceipt(order)}
                      className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                    >
                      View Receipt
                    </button>
                  </footer>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
