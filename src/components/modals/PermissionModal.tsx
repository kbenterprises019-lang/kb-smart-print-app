import { ScanLine, Mic } from 'lucide-react';
import type { PermissionKind } from '../../types';

interface PermissionModalProps {
  kind: PermissionKind | null;
  onAllow: () => void;
  onDeny: () => void;
}

export function PermissionModal({ kind, onAllow, onDeny }: PermissionModalProps) {
  if (!kind) return null;

  const isCamera = kind === 'camera';

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] p-4 flex items-center justify-center"
      onClick={onDeny}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="perm-title"
        className="animate-modal-in w-full max-w-md rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col items-center text-center gap-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-14 h-14 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center">
          {isCamera ? (
            <ScanLine className="w-7 h-7" aria-hidden="true" />
          ) : (
            <Mic className="w-7 h-7" aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h2
            id="perm-title"
            className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance"
          >
            {isCamera ? 'Allow Camera for Document Scanning' : 'Allow Microphone for Kannada Voice Typing'}
          </h2>
          <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            {isCamera
              ? 'KB Smart Print only uses your camera when you open Live Document Scanner or Perspective Crop. Scans stay private on your device until you save or print.'
              : 'KB Smart Print only listens while Kannada Voice Typing is active. Spoken audio converts directly to Unicode text you can copy or export.'}
          </p>
        </div>

        <div className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container p-3 flex items-center gap-2.5 text-left">
          {isCamera ? (
            <Mic className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
          ) : (
            <ScanLine className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
          )}
          <span className="font-body text-xs text-light-on-surface dark:text-dark-on-surface">
            {isCamera
              ? 'Microphone is requested separately when using Kannada Voice Typing.'
              : 'Camera is requested separately when using Live Document Scanner.'}
          </span>
        </div>

        <footer className="w-full flex flex-col gap-2">
          <button
            type="button"
            onClick={onAllow}
            className="w-full min-h-11 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container cursor-pointer"
          >
            Allow While Using App
          </button>
          <button
            type="button"
            onClick={onDeny}
            className="w-full min-h-11 px-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold cursor-pointer"
          >
            Not Now
          </button>
        </footer>
      </section>
    </div>
  );
}
