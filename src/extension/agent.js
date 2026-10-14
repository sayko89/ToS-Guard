// Talep üzerine sayfaya enjekte edilen içerik betiği (page-agent PageController dahil).
// Uzantıda: izole dünyada çalışır, service worker ile chrome.runtime mesajlarıyla konuşur.
// Demo/Cypress harness'ında: aynı paket iframe'e yüklenir ve window.__tosGuard üzerinden çağrılır.
import { extractDocument, looksLegal } from './lib/extract.js';
import { highlightQuote, clearHighlight } from './lib/highlight.js';

if (!window.__tosGuard) {
  const api = {
    extract: () => extractDocument(document),
    highlight: (q) => highlightQuote(q, document),
    clear: () => clearHighlight(document),
    looksLegal: () => looksLegal(document),
  };
  window.__tosGuard = api;

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith('tg:')) return;
      const run = async () => {
        switch (msg.type) {
          case 'tg:extract':
            return { ok: true, data: await api.extract() };
          case 'tg:highlight':
            return { ok: true, data: api.highlight(String(msg.quote || '')) };
          case 'tg:clear':
            api.clear();
            return { ok: true };
          case 'tg:ping':
            return { ok: true };
          default:
            return { ok: false, error: 'bilinmeyen mesaj' };
        }
      };
      run().then(sendResponse, (e) => sendResponse({ ok: false, error: String(e?.message || e) }));
      return true; // async yanıt
    });
  }
}
