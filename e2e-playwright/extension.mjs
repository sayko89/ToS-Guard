// Bu ortamda Cypress binary indirilemediği için uzantının kendisi Playwright ile uçtan uca doğrulandı.
// Gereken: npm run serve + npm run mock-llm (ayrı terminallerde), CHROME_PATH=<chromium yolu>
// Gerçek uzantıyı Chromium'a yükleyip uçtan uca dener (service worker + agent + page-agent + LLM).
import { chromium } from 'playwright-core';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const extPath = fileURLToPath(new URL('../dist/extension/', import.meta.url));
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tosguard-')), {
  executablePath: process.env.CHROME_PATH,
  headless: true,
  args: [`--disable-extensions-except=${extPath}`, `--load-extension=${extPath}`, '--headless=new'],
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
const id = sw.url().split('/')[2];
console.log('extension id', id);
const setup = await ctx.newPage();
await setup.goto(`chrome-extension://${id}/options.html`);
await setup.evaluate(() => chrome.storage.local.set({ baseURL: 'http://localhost:8788/v1', model: 'mock-model', apiKey: 'sk-mock' }));
const page = await ctx.newPage();
await page.goto('http://localhost:8787/demo/pages/akis-injection.html');
await page.waitForTimeout(800);
const tabId = await setup.evaluate(async () => (await chrome.tabs.query({ url: 'http://localhost:8787/*' }))[0].id);
const badge = await setup.evaluate((t) => chrome.action.getBadgeText({ tabId: t }), tabId);
console.log('badge', JSON.stringify(badge));
const opts = await ctx.newPage();
await opts.goto(`chrome-extension://${id}/options.html`);
const rep = await opts.evaluate((tabId) => new Promise((res) => {
  const port = chrome.runtime.connect({ name: 'tos-guard-panel' });
  const prog = [];
  port.onMessage.addListener((m) => { if (m.progress) prog.push(m.progress.stage); else res({ m, prog }); });
  port.postMessage({ id: 1, type: 'analyze', tabId });
}), tabId);
const r = rep.m.data;
if (!rep.m.ok) console.log('ERROR', rep.m.error);
else {
  console.log('progress', rep.prog.join(','));
  console.log('score', r.score, r.band.label, 'clauses', r.clauses.length, 'rejected', r.rejected.length, 'modes', r.meta.modes);
  console.log('injection visible', r.injection.removedVisible.length, 'hidden w/ instr', r.injection.hiddenWithInstructions.map((h) => h.method));
  console.log('stats', r.extractionStats);
}
const hl = await opts.evaluate((tabId) => new Promise((res) => {
  const port = chrome.runtime.connect({ name: 'tos-guard-panel' });
  port.onMessage.addListener((m) => res(m));
  port.postMessage({ id: 2, type: 'highlight', tabId, quote: 'Ödenen ücretler, yürürlükteki mevzuatın zorunlu kıldığı haller dışında iade edilmez' });
}), tabId);
console.log('highlight', JSON.stringify(hl));
await page.bringToFront();

const panel = await ctx.newPage();
await panel.goto(`chrome-extension://${id}/panel.html`);
await panel.waitForTimeout(800);

await ctx.close();
