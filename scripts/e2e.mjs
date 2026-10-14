// Statik sunucuyu başlatır, Cypress'i çalıştırır, sunucuyu kapatır.
// Kullanım: node scripts/e2e.mjs [spec-glob] [--headed]
import { spawn } from 'node:child_process';

const spec = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'cypress/e2e/**/*.cy.js';
const headed = process.argv.includes('--headed');
const server = spawn(process.execPath, ['scripts/serve.mjs', '8787'], { stdio: 'inherit' });
await new Promise((r) => setTimeout(r, 800));
const args = ['cypress', 'run', '--browser', process.env.CYPRESS_BROWSER || 'chrome', '--spec', spec];
if (headed) args.push('--headed');
const cy = spawn('npx', args, { stdio: 'inherit', shell: process.platform === 'win32' });
cy.on('exit', (code) => {
  server.kill();
  process.exit(code ?? 1);
});
