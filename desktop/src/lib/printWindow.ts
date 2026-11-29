/**
 * Opens A4 documents in their own window (Print · Save PDF · Close) instead of printing straight away.
 * The rendered document HTML is handed over through localStorage (same origin), then removed.
 */
import { isMobile, isTauri } from './platform';

export interface PrintPayload { title: string; html: string; fileName: string }

export async function openPrintWindow(container: HTMLElement, title: string, fileName = title) {
  const id = `${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
  const payload: PrintPayload = { title, html: container.innerHTML, fileName: fileName.replace(/[^\wঀ-৿ -]+/g, '').trim().replace(/\s+/g, '_') || 'document' };
  try { localStorage.setItem(`sd_print_${id}`, JSON.stringify(payload)); } catch { /* storage full */ }
  const url = `print.html?id=${id}`;
  if (isMobile) return openEmbedded(`/${url}&embed=1`);
  if (isTauri) {
    const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
    const w = new WebviewWindow(`print-${id}`, { url, title: `${title} — Print / Save PDF`, width: 1000, height: 900, center: true, focus: true });
    w.once('tauri://error', (e) => console.error('print window', e));
  } else {
    window.open(`/${url}`, '_blank', 'width=1000,height=900');
  }
}

/** Phone: Android has no second window, so the document opens full-screen inside the app. */
function openEmbedded(url: string) {
  document.getElementById('sd-print-overlay')?.remove();
  const o = document.createElement('div');
  o.id = 'sd-print-overlay';
  o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0F172A';
  const f = document.createElement('iframe');
  f.src = url;
  f.style.cssText = 'width:100%;height:100%;border:0;display:block';
  o.appendChild(f);
  document.body.appendChild(o);
  const close = (e: MessageEvent) => {
    if (e.origin !== location.origin || e.data?.type !== 'sd-print-close') return;
    o.remove(); window.removeEventListener('message', close);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); // also close the preview behind it
  };
  window.addEventListener('message', close);
}
