// Service worker: tek LLM çağrı noktası. API anahtarı yalnızca burada kullanılır;
// sayfaya (ve sayfadaki olası kötü niyetli betiklere) asla verilmez.
import { analyzeDocument } from '../core/analyze.js';
import { getSettings } from './settings.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
});

const detected = new Map(); // tabId -> {title}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === 'tg:legal-detected' && sender.tab?.id != null) {
    detected.set(sender.tab.id, { title: msg.title, url: sender.tab.url });
    chrome.action.setBadgeText({ tabId: sender.tab.id, text: '!' });
    chrome.action.setBadgeBackgroundColor({ tabId: sender.tab.id, color: '#d9480f' });
    chrome.action.setTitle({ tabId: sender.tab.id, title: 'ToS Guard: bu sayfa bir sözleşme/politika metni gibi görünüyor — analiz için tıklayın' });
    chrome.runtime.sendMessage({ type: 'tg:context-changed', tabId: sender.tab.id }).catch(() => {});
  }
});

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === 'loading') {
    detected.delete(tabId);
    chrome.storage.session.remove(`report:${tabId}`).catch(() => {});
  }
});

async function ensureAgent(tabId) {
  try {
    const r = await chrome.tabs.sendMessage(tabId, { type: 'tg:ping' });
    if (r?.ok) return;
  } catch {
    /* enjekte edilmemiş */
  }
  await chrome.scripting.executeScript({ target: { tabId }, files: ['agent.js'] });
}

async function send(tabId, msg) {
  await ensureAgent(tabId);
  const r = await chrome.tabs.sendMessage(tabId, msg);
  if (!r?.ok) throw new Error(r?.error || 'Sayfadan yanıt alınamadı');
  return r.data;
}

// Yan panel ile uzun ömürlü bağlantı (ilerleme bildirimi için)
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'tos-guard-panel') return;
  port.onMessage.addListener(async (msg) => {
    const reply = (data) => {
      try {
        port.postMessage({ id: msg.id, ...data });
      } catch {
        /* panel kapandı */
      }
    };
    try {
      switch (msg.type) {
        case 'context': {
          const tab = await chrome.tabs.get(msg.tabId);
          const saved = (await chrome.storage.session.get(`report:${msg.tabId}`))[`report:${msg.tabId}`];
          const s = await getSettings();
          reply({ ok: true, data: { title: tab.title, url: tab.url, detected: detected.has(msg.tabId), report: saved || null, hasKey: !!s.apiKey, model: s.model, autoAnalyze: s.autoAnalyze } });
          break;
        }
        case 'analyze': {
          const s = await getSettings();
          if (!s.apiKey) throw new Error('NO_KEY');
          port.postMessage({ id: msg.id, progress: { stage: 'extract' } });
          const doc = await send(msg.tabId, { type: 'tg:extract' });
          port.postMessage({ id: msg.id, progress: { stage: 'llm', done: 0, total: 1, paragraphs: doc.paragraphs.length } });
          const report = await analyzeDocument(doc, { baseURL: s.baseURL, model: s.model, apiKey: s.apiKey }, {
            onProgress: (p) => port.postMessage({ id: msg.id, progress: { stage: 'llm', ...p } }),
          });
          report.extractionStats = doc.stats;
          await chrome.storage.session.set({ [`report:${msg.tabId}`]: report }).catch(() => {});
          reply({ ok: true, data: report });
          break;
        }
        case 'highlight':
          reply({ ok: true, data: await send(msg.tabId, { type: 'tg:highlight', quote: msg.quote }) });
          break;
        default:
          reply({ ok: false, error: 'bilinmeyen istek' });
      }
    } catch (e) {
      reply({ ok: false, error: String(e?.message || e) });
    }
  });
});
