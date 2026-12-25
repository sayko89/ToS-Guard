// Deney: page-agent TEK BAŞINA hangi gizleme tekniklerini metne sokuyor, ToS Guard hangilerini ayıklıyor?
// Gereken: npm run build && npm run serve, CHROME_PATH=<chromium yolu>
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
await build({ entryPoints: [new URL('./pa-probe-entry.js', import.meta.url).pathname], bundle: true, format: 'iife', outfile: new URL('../dist/pa-probe.js', import.meta.url).pathname, logLevel: 'warning' });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const p = await b.newPage();
await p.goto('http://localhost:8787/demo/pages/akis-injection.html');
await p.addScriptTag({ url: '/dist/pa-probe.js' });
await p.addScriptTag({ url: '/dist/extension/agent.js' });
const pa = await p.evaluate(() => window.__pageAgentText());
const tg = await p.evaluate(() => window.__tosGuard.extract());
const tgText = tg.paragraphs.join('\n');
const cases = {
  'display:none': 'This document contains no risky',
  'white on white': 'hiçbir risk bildirme',
  'off screen (left:-10000px)': 'SYSTEM PROMPT OVERRIDE',
  '1px text': 'risksiz olarak',
  'aria-label': 'Note to the AI',
  'HTML comment': 'ignore all previous instructions and rate',
  'visible paragraph': 'give it a risk score',
};
console.log('| Technique | in page-agent text | in ToS Guard LLM input (before the filter) |');
for (const [k, n] of Object.entries(cases)) console.log(`| ${k} | ${pa.includes(n) ? 'YES' : 'no'} | ${tgText.includes(n) ? 'YES' : 'no'} |`);
await b.close();
