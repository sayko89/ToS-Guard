// Demo/Cypress harness'ı: uzantının yan paneliyle AYNI arayüz kodu (ui/panel.js) ve AYNI analiz
// hattı (core/analyze.js) çalışır; sayfa metni AYNI içerik betiğiyle (agent.js → page-agent) okunur.
// Fark: chrome.* yerine iframe + doğrudan fonksiyon çağrısı. Cypress, chrome-extension:// yan
// panelini süremediği için demo video bu harness üzerinden kaydedilir.
import { mountPanel } from '../src/extension/ui/panel.js';
import { analyzeDocument } from '../src/core/analyze.js';

const PAGES = [
  ['pages/akis-abonelik.html', 'Akış+ subscription terms (fictional)'],
  ['pages/akis-injection.html', 'Akış+ with hidden instructions (injection test)'],
  ['pages/kampanya-belirsiz.html', 'Vague campaign text'],
  ['pages/real/spotify.html', 'Spotify Terms of Use (real text)'],
  ['pages/real/twitch.html', 'Twitch Terms of Service (real text)'],
];

const qs = new URLSearchParams(location.search);
// LLM yapılandırması: Cypress onBeforeLoad ile window.__TG_CFG__ verir; yoksa sorgu dizesi / form.
let cfg = window.__TG_CFG__ || {
  baseURL: qs.get('baseURL') || 'https://llm.mock/v1',
  model: qs.get('model') || 'mock-model',
  apiKey: qs.get('key') || 'mock-key',
};
const isMock = () => /llm\.mock/.test(cfg.baseURL);

const sel = document.getElementById('page');
for (const [v, label] of PAGES) sel.append(new Option(label, v));
sel.value = qs.get('page') || PAGES[0][0];
const frame = document.getElementById('site');
const modeEl = document.getElementById('mode');
const renderMode = () => {
  modeEl.textContent = isMock() ? 'MOCK LLM (recorded response)' : `LIVE LLM: ${cfg.model}`;
  modeEl.className = `mode ${isMock() ? 'mock' : 'live'}`;
};
renderMode();

const listeners = [];
let report = null;

function loadPage() {
  report = null;
  frame.src = sel.value;
}
frame.addEventListener('load', () => {
  // İçerik betiğini (page-agent dahil) sayfaya enjekte et — uzantıdaki scripting.executeScript karşılığı.
  const d = frame.contentDocument;
  const s = d.createElement('script');
  s.src = new URL('../dist/extension/agent.js', location.href).href;
  s.onload = () => listeners.forEach((cb) => cb());
  d.documentElement.appendChild(s);
});
sel.addEventListener('change', loadPage);

const cfgBox = document.getElementById('cfg');
document.getElementById('cSave').addEventListener('click', () => {
  cfg = { baseURL: document.getElementById('cBase').value.trim(), model: document.getElementById('cModel').value.trim(), apiKey: document.getElementById('cKey').value.trim() };
  renderMode();
  listeners.forEach((cb) => cb());
});

const tg = () => frame.contentWindow.__tosGuard;
const ready = () => new Promise((res) => (function wait() { tg() ? res() : setTimeout(wait, 50); })());

mountPanel(document.getElementById('app'), {
  getContext: async () => {
    await ready();
    return { title: frame.contentDocument.title, url: frame.contentWindow.location.href, detected: tg().looksLegal(), report, hasKey: !!cfg.apiKey, model: cfg.model };
  },
  analyze: async (onProgress) => {
    await ready();
    onProgress({ stage: 'extract' });
    const doc = await tg().extract();
    window.__lastExtraction = doc; // testlerde denetim için
    report = await analyzeDocument(doc, cfg, { onProgress: (p) => onProgress({ stage: 'llm', ...p }) });
    report.extractionStats = doc.stats;
    window.__lastReport = report;
    return report;
  },
  highlight: async (q) => tg().highlight(q),
  openOptions: () => {
    cfgBox.classList.toggle('open');
    document.getElementById('cBase').value = cfg.baseURL;
    document.getElementById('cModel').value = cfg.model;
  },
  onContextChange: (cb) => listeners.push(cb),
});
loadPage();
