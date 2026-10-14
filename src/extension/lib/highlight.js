// Doğrulanmış alıntıyı orijinal sayfada bulup işaretler (CSS Custom Highlight API —
// sayfanın DOM'unu değiştirmez) ve oraya kaydırır.
import { normalizeWithMap, normalize } from '../../core/text.js';

const NAME = 'tos-guard';

function ensureStyle(doc) {
  if (doc.getElementById('tos-guard-hl-style')) return;
  const s = doc.createElement('style');
  s.id = 'tos-guard-hl-style';
  s.textContent = `::highlight(${NAME}){background:#ffd43b;color:#111}`;
  (doc.head || doc.documentElement).appendChild(s);
}

export function highlightQuote(quote, doc = document) {
  const win = doc.defaultView;
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let all = '';
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.tagName)) continue;
    nodes.push({ node: n, start: all.length });
    all += n.nodeValue + ' ';
  }
  const { norm, map } = normalizeWithMap(all);
  const nq = normalize(quote);
  const at = norm.indexOf(nq);
  if (at < 0) return { found: false };
  const s = map[at];
  const e = map[at + nq.length - 1] + 1;
  const locate = (off) => {
    let lo = 0;
    for (let i = 0; i < nodes.length; i++) if (nodes[i].start <= off) lo = i;
    const n = nodes[lo];
    return { node: n.node, offset: Math.min(off - n.start, n.node.nodeValue.length) };
  };
  const a = locate(s);
  const b = locate(e);
  const range = doc.createRange();
  range.setStart(a.node, a.offset);
  range.setEnd(b.node, b.offset);

  // Kapalı <details> içindeyse aç
  const det = a.node.parentElement?.closest('details');
  if (det && !det.open) det.open = true;

  if (win.CSS?.highlights && win.Highlight) {
    ensureStyle(doc);
    win.CSS.highlights.set(NAME, new win.Highlight(range));
  } else {
    const sel = win.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  const rect = range.getBoundingClientRect();
  win.scrollTo({ top: win.scrollY + rect.top - win.innerHeight / 3, behavior: 'smooth' });
  return { found: true };
}

export function clearHighlight(doc = document) {
  doc.defaultView.CSS?.highlights?.delete(NAME);
}
