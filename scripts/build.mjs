// Derleme: dist/extension (yüklenmemiş uzantı olarak Chrome'a yüklenir) + dist/demo (harness).
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { markdownToParagraphs } from '../src/core/text.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const ext = `${root}dist/extension`;
rmSync(`${root}dist`, { recursive: true, force: true });
mkdirSync(ext, { recursive: true });

execSync('node scripts/gen-validator.mjs', { cwd: root, stdio: 'inherit' });

const common = { bundle: true, target: 'chrome116', legalComments: 'none', logLevel: 'warning', sourcemap: false };
await build({ ...common, entryPoints: [`${root}src/extension/background.js`], outfile: `${ext}/background.js`, format: 'esm' });
for (const [entry, out] of [
  ['agent.js', 'agent.js'],
  ['detector.js', 'detector.js'],
  ['panel-entry.js', 'panel.js'],
  ['options-entry.js', 'options.js'],
]) {
  await build({ ...common, entryPoints: [`${root}src/extension/${entry}`], outfile: `${ext}/${out}`, format: 'iife' });
}
await build({ ...common, entryPoints: [`${root}demo/harness.js`], outfile: `${root}dist/demo/harness.js`, format: 'iife' });

for (const f of ['manifest.json', 'panel.html', 'options.html']) cpSync(`${root}src/extension/${f}`, `${ext}/${f}`);
cpSync(`${root}src/extension/ui/panel.css`, `${ext}/panel.css`);
cpSync(`${root}src/extension/icons`, `${ext}/icons`, { recursive: true });

// Gerçek ToS metinlerinden demo sayfaları (eval verisiyle aynı kaynak)
const commit = readFileSync(`${root}eval/data/SOURCE_COMMIT`, 'utf8').trim();
mkdirSync(`${root}demo/pages/real`, { recursive: true });
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
for (const f of readdirSync(`${root}eval/data`).filter((f) => f.endsWith('.md'))) {
  const name = f.replace('.md', '');
  const paras = markdownToParagraphs(readFileSync(`${root}eval/data/${f}`, 'utf8'));
  const body = paras.map((p) => (p.length < 90 && !/[.:;]$/.test(p) ? `<h2>${esc(p)}</h2>` : `<p>${esc(p)}</p>`)).join('\n');
  const title = `${name[0].toUpperCase()}${name.slice(1)} Terms of Service (Open Terms Archive kopyası)`;
  writeFileSync(
    `${root}demo/pages/real/${name}.html`,
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>body{font:15px/1.6 Georgia,serif;max-width:760px;margin:0 auto;padding:24px;color:#222;background:#fff}h2{font-size:18px;margin-top:24px}</style></head><body>\n<!-- Kaynak: github.com/OpenTermsArchive/pga-versions @ ${commit} — ${name} -->\n<h1>${esc(title)}</h1>\n${body}\n</body></html>\n`,
  );
}
console.log('build ok →', ext);
