import {
  RefreshCw,
  Store,
  FolderOpen,
  Languages,
  Moon,
  Bell,
  Share2,
  Headphones,
  ShieldCheck,
  LogOut,
  ChevronRight,
  BookOpen,
  Smartphone,
} from 'lucide-react';
import type { Branch, CloudDocument, Language, ToolId } from '../../types';
import { I18N } from '../../data/i18n';
import { PWAInstallButton } from '../PWAInstallButton';
import { exportWorkspaceBackup, importWorkspaceBackup, workspaceCommand } from '../../utils/embeddedWorkspace';

interface ProfileViewProps {
  lang: Language;
  darkMode: boolean;
  notificationsEnabled: boolean;
  alwaysReadPdf: boolean;
  branch: Branch;
  documents: CloudDocument[];
  onToggleLang: () => void;
  onToggleDark: () => void;
  onToggleNotifications: () => void;
  onToggleAlwaysReadPdf: () => void;
  onPreviewPdfPopup: () => void;
  onOpenBranchQr: () => void;
  onOpenCloudDocs: () => void;
  onOpenWhatsappGuide: () => void;
  onOpenTool: (tool: ToolId) => void;
  onOpenStaffPanel: () => void;
  onSignOut: () => void;
  embeddedWorkspace?: boolean;
  accountLogin?: string;
}

export function ProfileView({
  lang,
  darkMode,
  notificationsEnabled,
  alwaysReadPdf,
  branch,
  documents,
  onToggleLang,
  onToggleDark,
  onToggleNotifications,
  onToggleAlwaysReadPdf,
  onPreviewPdfPopup,
  onOpenBranchQr,
  onOpenCloudDocs,
  onOpenWhatsappGuide,
  onOpenTool,
  onOpenStaffPanel,
  onSignOut,
  embeddedWorkspace = false,
  accountLogin,
}: ProfileViewProps) {
  const t = I18N[lang];
  const totalMB = documents.reduce((acc, d) => acc + d.sizeMB, embeddedWorkspace ? 0 : 41.5);

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      {/* Account Identity Card */}
      <section aria-label="Account identity">
        <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="font-headline text-lg font-bold">{embeddedWorkspace ? (accountLogin || "KB").slice(0,2).toUpperCase() : "KB"}</span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <h1 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {embeddedWorkspace ? accountLogin || "Customer account" : "Karthik Bhat"}
              </h1>
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {embeddedWorkspace ? "Signed in to KB Smart Print" : "+91 98450 21490 · Synced Account"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{embeddedWorkspace ? "Cloud Drive available in app" : "Google Drive Connected"}</span>
            </span>
            <span className="font-body text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {embeddedWorkspace ? "Local workspace" : totalMB.toFixed(0) + " MB / 1 GB"}
            </span>
          </div>
        </article>
      </section>

      {/* Branch & Storage */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
          {t.branchStorage}
        </h2>

        <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
          <button
            type="button"
            onClick={onOpenBranchQr}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Store className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Preferred Print Branch
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {branch.code} · {lang === 'kn' ? branch.nameKn : branch.name} (24/7 Cloud Queue)
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenCloudDocs}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FolderOpen className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Saved Cloud Documents
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {documents.length} files · Print jobs auto-delete 24h after pickup
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>
        </article>
      </section>

      {/* Preferences */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
          {t.preferences}
        </h2>

        <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
          <button
            type="button"
            onClick={onToggleLang}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Languages className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {t.appLanguage}
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.appLanguageSub}
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-light-primary dark:text-dark-primary shrink-0">
              {lang === 'en' ? 'English' : 'ಕನ್ನಡ'}
            </span>
          </button>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Moon className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {t.darkTheme}
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.darkThemeSub}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              aria-label="Toggle dark theme"
              onClick={onToggleDark}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer ${
                darkMode
                  ? 'bg-dark-primary justify-end'
                  : 'bg-light-surface-variant justify-start'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full transition-transform ${
                  darkMode ? 'bg-dark-on-primary' : 'bg-light-surface-container-lowest shadow-sm'
                }`}
              />
            </button>
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Bell className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {t.orderNotif}
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.orderNotifSub}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notificationsEnabled}
              aria-label="Toggle order notifications"
              onClick={onToggleNotifications}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer ${
                notificationsEnabled
                  ? 'bg-light-primary dark:bg-dark-primary justify-end'
                  : 'bg-light-surface-variant dark:bg-dark-surface-variant justify-start opacity-70'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white dark:bg-dark-on-primary shadow-sm" />
            </button>
          </div>
        </article>
      </section>

      {/* Phone & PDF Reader Integration */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
          {lang === 'kn' ? 'ಫೋನ್ ಮತ್ತು PDF ರೀಡರ್' : 'Phone & PDF Reader'}
        </h2>

        <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
          <div className="p-4 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <Smartphone className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {lang === 'kn' ? 'ಫೋನ್‌ನಲ್ಲಿ KB ಪ್ರಿಂಟ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ' : 'Install as Default PDF Reader'}
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lang === 'kn'
                    ? 'ಯಾವುದೇ PDF ಫೈಲ್ ತೆರೆಯುವಾಗ KB ಪ್ರಿಂಟ್ ಆ್ಯಪ್ ಪಾಪ್‌ಅಪ್‌ನಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.'
                    : 'Choose KB Smart Print when opening .pdf files from your phone or WhatsApp.'}
                </span>
              </div>
            </div>
            {!embeddedWorkspace && <PWAInstallButton />}
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BookOpen className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {lang === 'kn' ? 'ಯಾವಾಗಲೂ ರೀಡಿಂಗ್ ಮೋಡ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ' : 'Always open PDFs in Reading Mode'}
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lang === 'kn'
                    ? 'ಪಾಪ್‌ಅಪ್ ಸ್ಕಿಪ್ ಮಾಡಿ ನೇರವಾಗಿ PDF ಓದಿ'
                    : 'Skip the chooser popup and open straight into reader view'}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={alwaysReadPdf}
              aria-label="Always open PDFs in Reading Mode"
              onClick={onToggleAlwaysReadPdf}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer ${
                alwaysReadPdf
                  ? 'bg-light-primary dark:bg-dark-primary justify-end'
                  : 'bg-light-surface-variant dark:bg-dark-surface-variant justify-start opacity-70'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white dark:bg-dark-on-primary shadow-sm" />
            </button>
          </div>

          <button
            type="button"
            onClick={onPreviewPdfPopup}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <BookOpen className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {lang === 'kn' ? 'PDF ಓಪನ್ ಪಾಪ್‌ಅಪ್ ಪರಿಶೀಲಿಸಿ' : 'Preview PDF Open Popup'}
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lang === 'kn'
                    ? 'ರೀಡಿಂಗ್ ಟೈಪ್ PDF ವೀಕ್ಷಕವನ್ನು ಈಗಲೇ ಪರೀಕ್ಷಿಸಿ'
                    : 'Try the phone-style chooser & distraction-free reader'}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>
        </article>
      </section>

      {/* Help & Access */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
          {t.helpAccess}
        </h2>

        <article className="w-full rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
          <button
            type="button"
            onClick={onOpenWhatsappGuide}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Share2 className="w-5 h-5 text-light-secondary dark:text-dark-secondary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  WhatsApp Direct Print Guide
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Share files straight from WhatsApp to KB Print
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('ai-support')}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Headphones className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  AI Customer Support
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  24/7 order, UPI &amp; branch assistance
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>

          {!embeddedWorkspace && <button
            type="button"
            onClick={onOpenStaffPanel}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <ShieldCheck className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" aria-hidden="true" />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Staff &amp; Admin Login
                </span>
                <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Branch counter queue management
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
          </button>}
          {embeddedWorkspace && <div className="p-4 flex flex-col gap-3">
            <button type="button" onClick={() => void workspaceCommand('cloud')}>Open native Cloud Drive</button>
            <button type="button" onClick={() => void exportWorkspaceBackup().catch(e => alert(String(e)))}>Export workspace backup</button>
            <label>Import original workspace backup<input type="file" accept="application/json,.json" onChange={e => { const file=e.target.files?.[0]; if(file) void importWorkspaceBackup(file).catch(err => alert(String(err))); }} /></label>
          </div>}
        </article>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-error dark:text-dark-error border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-error-container/30 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>{t.signOut}</span>
        </button>
      </section>
    </div>
  );
}

