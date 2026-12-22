import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export async function openLivePortal(view: 'print' | 'track' | 'admin', branch?: string): Promise<void> {
  const url = new URL('https://kb-smart-print.pages.dev/');
  url.searchParams.set('view', view);
  if (branch && view === 'print') url.searchParams.set('branch', branch);
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url: url.toString() });
  } else {
    window.location.assign(url.toString());
  }
}
