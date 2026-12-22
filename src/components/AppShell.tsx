import type { ReactNode } from 'react';
import {
  Printer,
  Home,
  ReceiptText,
  Wrench,
  User,
  QrCode,
  CloudCheck,
  Clock,
  Moon,
  Sun,
} from 'lucide-react';
import type { Branch, Language, TabId } from '../types';
import { I18N } from '../data/i18n';

interface AppShellProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  branch: Branch;
  onOpenBranchQr: () => void;
  cartCount: number;
  activeOrderCount: number;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: TabId; icon: typeof Home; labelKey: string }> = [
  { id: 'home', icon: Home, labelKey: 'navHome' },
  { id: 'print', icon: Printer, labelKey: 'navPrint' },
  { id: 'orders', icon: ReceiptText, labelKey: 'navOrders' },
  { id: 'tools', icon: Wrench, labelKey: 'navTools' },
  { id: 'profile', icon: User, labelKey: 'navProfile' },
];

export function AppShell({
  activeTab,
  onTabChange,
  lang,
  onToggleLang,
  darkMode,
  onToggleDark,
  branch,
  onOpenBranchQr,
  cartCount,
  activeOrderCount,
  children,
}: AppShellProps) {
  const t = I18N[lang];
  const branchLabel = lang === 'kn' ? `${branch.code} · ${branch.nameKn}` : `${branch.code} · ${branch.name}`;

  return (
    <div className="min-h-screen w-full bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface flex">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 sticky top-0 h-screen bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant p-5 justify-between">
        <div className="flex flex-col gap-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onTabChange('home')}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-light-primary dark:bg-dark-primary flex items-center justify-center shrink-0">
              <Printer className="w-5 h-5 text-light-on-primary dark:text-dark-on-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate whitespace-nowrap">
                {t.brand}
              </span>
              <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {branchLabel}
              </span>
            </div>
          </button>

          {/* Primary Nav */}
          <nav aria-label="Main navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ id, icon: Icon, labelKey }) => {
              const isActive = activeTab === id;
              const badgeCount = id === 'print' ? cartCount : id === 'orders' ? activeOrderCount : 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.4 : 1.9} aria-hidden="true" />
                    <span>{t[labelKey]}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span className="font-mono text-xs tabular-nums text-light-primary dark:text-dark-primary">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Branch Status Summary */}
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-light-secondary dark:text-dark-secondary">
              <CloudCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.queueBadge}</span>
            </div>
            <div
              className={`flex items-center gap-2 text-xs font-medium ${
                branch.pcOnline
                  ? 'text-light-secondary dark:text-dark-secondary'
                  : 'text-light-tertiary dark:text-dark-tertiary'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Check live printer status on website</span>
            </div>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="flex flex-col gap-2.5 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={onOpenBranchQr}
            className="w-full flex items-center justify-center gap-2 min-h-11 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'kn' ? 'ಶಾಖೆ QR ಕೋಡ್' : 'Branch & Pickup QR'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-10 px-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold cursor-pointer whitespace-nowrap"
              aria-label="Switch language between English and Kannada"
            >
              {lang === 'en' ? 'EN / ಕನ್ನಡ' : 'ಕನ್ನಡ / EN'}
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              className="min-h-10 px-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              aria-label="Toggle dark theme"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top App Header (Faithful to Stitch HTML) */}
        <header className="md:hidden sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-light-primary dark:bg-dark-primary flex items-center justify-center shrink-0">
              <Printer className="w-[18px] h-[18px] text-light-on-primary dark:text-dark-on-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-[16px] leading-[20px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                {t.brand}
              </span>
              <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {branchLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center justify-center min-h-9 px-3 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Switch language between English and Kannada"
            >
              {lang === 'en' ? 'EN / ಕನ್ನಡ' : 'ಕನ್ನಡ / EN'}
            </button>

            <button
              type="button"
              onClick={onOpenBranchQr}
              aria-label="Open Branch QR"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0 cursor-pointer"
            >
              <QrCode className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Content Container */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-8 py-5 md:py-8 pb-24 md:pb-12">
          <div role="note" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            Android preview · Real printing, payments and tracking use the official website. Example documents are local; AI tools may require a configured backend.
          </div>
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar (5 Tabs) */}
        <nav
          aria-label="Main navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant"
        >
          <div className="grid grid-cols-5 h-16">
            {NAV_ITEMS.map(({ id, icon: Icon, labelKey }) => {
              const isActive = activeTab === id;
              const badgeCount = id === 'print' ? cartCount : id === 'orders' ? activeOrderCount : 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <div className="relative">
                    <Icon
                      className="w-5 h-5"
                      strokeWidth={isActive ? 2.5 : 1.8}
                      aria-hidden="true"
                    />
                    {badgeCount > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-[10px] leading-4 text-center tabular-nums">
                        {badgeCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] leading-none whitespace-nowrap">{t[labelKey]}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
