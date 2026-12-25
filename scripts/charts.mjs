// README charts: drawn as SVG from eval/results/rules.json and src/core/score.js, so no number is typed by hand.
// Usage: npm run charts  → docs/charts/<name>-<theme>.svg
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CATEGORIES } from '../src/core/taxonomy.js';
import { computeScore, K } from '../src/core/score.js';

const OUT = new URL('../docs/charts/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const { results } = JSON.parse(readFileSync(new URL('../eval/results/rules.json', import.meta.url), 'utf8'));

const THEMES = {
  light: { bg: '#ffffff', ink: '#191919', sub: '#59636e', grid: '#e4e7eb', a: '#257de0', b: '#f47230' },
  dark: { bg: '#0d1117', ink: '#efefef', sub: '#9198a1', grid: '#262c36', a: '#338ced', b: '#e76624' },
};
const T = {
  en: {
    caught: 'Caught', missed: 'Missed', fa: 'False alarms', total: 'Total weighted contribution', high: 'High risk (60+)', mid: 'Medium risk (30+)',
    docsTitle: 'Rule baseline by document', docsSub: 'Required clauses, and false alarms on the same scale',
    catTitle: 'Rule baseline by category', catSub: 'Required clauses in five documents, 45 in total',
    curveTitle: 'How contributions become a score', curveSub: 'Score = 100 × (1 − e^(−total / 30))',
    ex: ['1 clause', '2 clauses', '3 clauses'],
  },
};
const NAMES = { instagram: 'Instagram', linkedin: 'LinkedIn', reddit: 'Reddit', spotify: 'Spotify', twitch: 'Twitch' };

const W = 760;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (x, y, s, fill, o = '') => `<text x="${x}" y="${y}" fill="${fill}" ${o}>${esc(s)}</text>`;
const END = 'text-anchor="end"';
const MID = 'text-anchor="middle"';
// Bar with a square left edge and an optional 4px rounded right end
const bar = (x, y, w, h, fill, round) => {
  const r = round ? 4 : 0;
  return `<path d="M${x},${y}h${w - r}${r ? `q${r},0 ${r},${r}v${h - 2 * r}q0,${r} -${r},${r}` : `v${h}`}h${r - w}z" fill="${fill}"/>`;
};
const frame = (h, c, title, sub, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-label="${esc(title)}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif" font-size="14">
<rect width="${W}" height="${h}" fill="${c.bg}"/>
${text(16, 30, title, c.ink, 'font-size="18" font-weight="600"')}
${text(16, 52, sub, c.sub)}
${body}
</svg>
`;
const legend = (c, items) => {
  let x = 16;
  return items.map(([label, fill]) => {
    const s = `<rect x="${x}" y="68" width="12" height="12" rx="3" fill="${fill}"/>${text(x + 18, 79, label, c.sub)}`;
    x += 40 + label.length * 8;
    return s;
  }).join('');
};
// Stacked caught | missed bar with the values inside the segments
const stack = (x0, y, h, px, caught, missed, c) => {
  let s = '';
  const w1 = caught * px;
  if (caught) s += bar(x0, y, w1 - (missed ? 1 : 0), h, c.a, !missed) + text(x0 + w1 / 2, y + h / 2 + 5, caught, '#ffffff', MID + ' font-weight="600"');
  if (missed) s += bar(x0 + w1 + (caught ? 1 : 0), y, missed * px - (caught ? 1 : 0), h, c.b, true) + text(x0 + w1 + (missed * px) / 2, y + h / 2 + 5, missed, '#191919', MID + ' font-weight="600"');
  return s;
};

function docs(c, t) {
  const px = 16, xA = 110, xB = 400, y0 = 128, step = 38, h = 22;
  let s = legend(c, [[t.caught, c.a], [t.missed, c.b]]);
  s += text(xA, 112, `${t.caught} + ${t.missed.toLowerCase()}`, c.sub) + text(xB, 112, t.fa, c.sub);
  results.forEach((r, i) => {
    const y = y0 + i * step;
    s += text(xA - 12, y + 16, NAMES[r.doc], c.ink, END) + stack(xA, y, h, px, r.caught.length, r.missed.length, c);
    const f = r.falseAlarms.length;
    s += bar(xB, y, f * px, h, c.sub, true) + text(xB + f * px + 8, y + 16, f, c.ink);
  });
  return s;
}

const byCat = {};
for (const r of results) {
  for (const x of r.caught) (byCat[x.category] ||= [0, 0])[0]++;
  for (const x of r.missed) (byCat[x.category] ||= [0, 0])[1]++;
}
const cats = Object.entries(byCat).sort(([, a], [, b]) => b[0] + b[1] - a[0] - a[1] || b[0] - a[0]);
function categories(c, t) {
  const px = 50, x0 = 250, y0 = 98, step = 30;
  return legend(c, [[t.caught, c.a], [t.missed, c.b]]) + cats.map(([k, [a, b]], i) => text(x0 - 12, y0 + i * step + 15, CATEGORIES[k].label, c.ink, END) + stack(x0, y0 + i * step, 20, px, a, b, c)).join('');
}

// Example: high-severity clauses with verified quotes
const EX = ['auto_renewal', 'arbitration_class_waiver', 'no_refund'].map((category) => ({ category, severity: 'high', verification: 'exact' }));
const examples = EX.map((_, i) => {
  const r = computeScore(EX.slice(0, i + 1));
  return { total: r.breakdown.reduce((s, b) => s + b.points, 0), score: r.score, band: r.band.key };
});
function curve(c, t) {
  const x0 = 56, x1 = 730, yb = 330, yt = 84, MAX = 100;
  const X = (v) => +(x0 + ((x1 - x0) * v) / MAX).toFixed(1);
  const Y = (v) => +(yb - ((yb - yt) * v) / 100).toFixed(1);
  let s = '';
  for (const v of [0, 20, 40, 60, 80, 100]) s += `<path d="M${x0},${Y(v)}H${x1}" stroke="${c.grid}"/>` + text(x0 - 10, Y(v) + 5, v, c.sub, END);
  for (const v of [0, 20, 40, 60, 80, 100]) s += text(X(v), yb + 22, v, c.sub, MID);
  s += text((x0 + x1) / 2, yb + 46, t.total, c.sub, MID);
  for (const [v, l] of [[30, t.mid], [60, t.high]]) s += `<path d="M${x0},${Y(v)}H${x1}" stroke="${c.sub}" stroke-width="1.5" stroke-dasharray="6 4"/>` + text(x1, Y(v) + 18, l, c.sub, END);
  const pts = Array.from({ length: 101 }, (_, i) => `${X(i)},${Y(100 * (1 - Math.exp(-i / K)))}`);
  s += `<path d="M${pts.join('L')}" fill="none" stroke="${c.a}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  examples.forEach((e, i) => {
    const y = Y(100 * (1 - Math.exp(-e.total / K)));
    s += `<circle cx="${X(e.total)}" cy="${y}" r="5" fill="${c.a}" stroke="${c.bg}" stroke-width="2"/>` + (i === 2 ? text(X(e.total) - 10, y - 9, `${t.ex[i]}: ${e.score}`, c.ink, END + ' font-weight="600"') : text(X(e.total) + 12, y + 14, `${t.ex[i]}: ${e.score}`, c.ink, 'font-weight="600"'));
  });
  return s;
}

for (const t of Object.values(T)) {
  for (const [mode, c] of Object.entries(THEMES)) {
    const save = (name, svg) => writeFileSync(new URL(`${name}-${mode}.svg`, OUT), svg);
    save('documents', frame(330, c, t.docsTitle, t.docsSub, docs(c, t)));
    save('categories', frame(98 + cats.length * 30 + 12, c, t.catTitle, t.catSub, categories(c, t)));
    save('score', frame(392, c, t.curveTitle, t.curveSub, curve(c, t)));
  }
}
console.log('charts → docs/charts', JSON.stringify(examples));
