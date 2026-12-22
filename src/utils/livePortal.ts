import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { isEmbeddedWorkspace, workspaceCommand } from './embeddedWorkspace';

export async function openLivePortal(view: 'print' | 'track' | 'admin', branch?: string): Promise<void> {
  if (isEmbeddedWorkspace) {
    if (view === 'admin') throw new Error('Admin access is not available in the customer app.');
    await workspaceCommand(view === 'print' ? 'pick' : 'track');
    return;
  }
  const url = new URL('https://kb-smart-print.pages.dev/');
  url.searchParams.set('view', view);
  if (branch && view === 'print') url.searchParams.set('branch', branch);
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url: url.toString() });
  } else {
    window.location.assign(url.toString());
  }
}
