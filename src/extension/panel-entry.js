// Uzantı yan paneli: UI'ı chrome API'lerine bağlayan "bridge".
import { mountPanel } from './ui/panel.js';

const port = chrome.runtime.connect({ name: 'tos-guard-panel' });
let seq = 0;
const pending = new Map();
port.onMessage.addListener((m) => {
  const p = pending.get(m.id);
  if (!p) return;
  if (m.progress) return p.onProgress?.(m.progress);
  pending.delete(m.id);
  m.ok ? p.resolve(m.data) : p.reject(new Error(m.error));
});
function request(msg, onProgress) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress });
    port.postMessage({ ...msg, id });
  });
}
async function activeTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

const listeners = [];
const fire = () => listeners.forEach((cb) => cb());
chrome.tabs.onActivated.addListener(fire);
chrome.tabs.onUpdated.addListener((_id, info) => info.status === 'complete' && fire());
chrome.runtime.onMessage.addListener((m) => m?.type === 'tg:context-changed' && fire());
chrome.storage.onChanged.addListener((_c, area) => area === 'local' && fire());

mountPanel(document.getElementById('app'), {
  getContext: async () => request({ type: 'context', tabId: await activeTabId() }),
  analyze: async (onProgress) => request({ type: 'analyze', tabId: await activeTabId() }, onProgress),
  highlight: async (quote) => request({ type: 'highlight', tabId: await activeTabId(), quote }),
  openOptions: () => chrome.runtime.openOptionsPage(),
  onContextChange: (cb) => listeners.push(cb),
});
