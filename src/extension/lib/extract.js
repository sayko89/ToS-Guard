// Sayfa metnini yakalama (içerik betiğinde, sayfanın içinde çalışır).
//
// İki katman birlikte çalışır:
//  1) page-agent PageController — DOM'u LLM'e uygun METİN olarak okur ve kendi görünürlük
//     filtresini uygular (display/visibility/opacity, en üstteki öğe kontrolü).
//  2) TOS-GUARD ek kontrolleri — page-agent'in tam sayfa modunda yakalamadığı gizleme
//     tekniklerini (ekran dışına itme, 1px/küçük yazı, arka planla aynı renk, clip) ayıklar
//     ve paragraf yapısını blok öğelere göre yeniden kurar (page-agent satırları metin
//     düğümü bazındadır; bağlantı içeren bir cümle bölünürdü → alıntı doğrulaması bozulurdu).
// Bir metin düğümü yalnızca HER İKİ katman da "görünür" derse analize girer.

import { PageController } from '@page-agent/page-controller';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'IFRAME', 'OBJECT']);
const INLINE_DISPLAYS = new Set(['inline', 'inline-block', 'inline-flex', 'inline-grid', 'contents', 'ruby', 'ruby-text']);
export const MAX_CHARS = 120000;

/** page-agent çıktısındaki işaretleri ([12]<a ...> ... />) atıp düz metin satırlarına çevirir. */
export function pageAgentLines(simplified) {
  return simplified
    .split('\n')
    .map((l) =>
      l
        .replace(/^\s*\*?\[\d+\]<[\w-]+(?:\s[^>]*)?>/, '')
        .replace(/^\s*<\/?[\w-]+>\s*$/, '')
        .replace(/\s*\/>\s*$/, '')
        .trim(),
    )
    .filter((l) => l.length > 0);
}

function parseRGB(c) {
  const m = c && c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = '1'] = m[1].split(/[\s,\/]+/).filter(Boolean);
  return { r: +r, g: +g, b: +b, a: parseFloat(a) };
}
function lum({ r, g, b }) {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function effectiveBg(el, win) {
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const bg = parseRGB(win.getComputedStyle(e).backgroundColor);
    if (bg && bg.a > 0.5) return bg;
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

/** Görünür sayılan bir öğede ek gizleme tekniği var mı? Varsa yöntem adını döndürür. */
export function stealthMethod(el, win, doc) {
  const st = win.getComputedStyle(el);
  const fs = parseFloat(st.fontSize);
  if (fs > 0 && fs < 5) return 'tiny text (' + fs + 'px)';
  const fg = parseRGB(st.color);
  if (fg) {
    if (fg.a < 0.15) return 'transparent text';
    const bg = effectiveBg(el, win);
    const L1 = lum(fg);
    const L2 = lum(bg);
    const contrast = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (contrast < 1.25) return 'same color as the background';
  }
  const r = el.getBoundingClientRect();
  const sx = win.scrollX;
  const sy = win.scrollY;
  const docW = Math.max(doc.documentElement.scrollWidth, win.innerWidth);
  if (r.right + sx <= 0 || r.bottom + sy <= 0 || r.left + sx >= docW + 50) return 'off-screen position';
  if (r.width <= 2 && r.height <= 2) return '1px box';
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const s = e === el ? st : win.getComputedStyle(e);
    if (s.clipPath && /inset\(\s*(50|100)%/.test(s.clipPath)) return 'clip-path';
    if (s.clip && /rect\(\s*0(px)?,?\s+0(px)?,?\s+0(px)?,?\s+0(px)?\s*\)/.test(s.clip)) return 'clip';
    const tIndent = parseFloat(s.textIndent);
    if (tIndent < -999) return 'text-indent';
  }
  return null;
}

function blockAncestor(el, win) {
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    if (e.tagName === 'BODY') return e;
    const d = win.getComputedStyle(e).display;
    if (!INLINE_DISPLAYS.has(d)) return e;
  }
  return el;
}

function insideClosedDetails(el) {
  for (let e = el; e; e = e.parentElement) {
    if (e.tagName === 'DETAILS' && !e.open) return !(el.closest('summary'));
  }
  return false;
}

/**
 * @param {Document} doc
 * @returns {Promise<{url,title,paragraphs:string[],hiddenFindings:Array,stats:object,truncated:boolean,pageAgentChars:number}>}
 */
export async function extractDocument(doc = document) {
  const win = doc.defaultView;

  // 1) page-agent: DOM → metin (tam sayfa, viewportExpansion = -1)
  const pc = new PageController({ viewportExpansion: -1, highlightOpacity: 0, highlightLabelOpacity: 0 });
  let simplified = '';
  try {
    simplified = await pc.updateTree();
  } finally {
    try {
      await pc.cleanUpHighlights();
      pc.dispose();
    } catch {
      /* yoksay */
    }
  }
  const paText = pageAgentLines(simplified).join('\n').replace(/\s+/g, ' ');
  const seenByPageAgent = (t) => paText.includes(t.replace(/\s+/g, ' ').trim());

  // 2) Metin düğümlerini dolaş: görünür olanları bloklara grupla, gizli olanları raporla
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = n.parentElement;
      if (!p || SKIP_TAGS.has(p.tagName) || p.closest('#tos-guard-root')) return NodeFilter.FILTER_REJECT;
      return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const paragraphs = [];
  const hiddenFindings = [];
  const hiddenByEl = new Map();
  let curBlock = null;
  let cur = '';
  let visibleChars = 0;
  let hiddenChars = 0;
  let collapsedChars = 0;
  const flush = () => {
    const t = cur.replace(/\s+/g, ' ').trim();
    if (t.length > 1) paragraphs.push(t);
    cur = '';
  };
  const addHidden = (el, text, method) => {
    hiddenChars += text.length;
    const key = el;
    if (hiddenByEl.has(key)) hiddenByEl.get(key).text += ' ' + text;
    else {
      const f = { text, method, tag: el.tagName.toLowerCase() };
      hiddenByEl.set(key, f);
      hiddenFindings.push(f);
    }
  };

  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    const text = n.nodeValue;
    const trimmed = text.trim();
    let visible;
    try {
      visible = el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    } catch {
      const s = win.getComputedStyle(el);
      visible = s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
    }
    if (!visible) {
      if (insideClosedDetails(el)) {
        // Kapalı akordiyon (<details>): meşru ve yaygın; içerik analize girer ama ayrıca sayılır.
        collapsedChars += trimmed.length;
      } else {
        if (trimmed.length >= 15) addHidden(el, trimmed, 'hidden with CSS (display/visibility/opacity)');
        continue;
      }
    } else {
      const stealth = stealthMethod(el, win, doc);
      if (stealth) {
        if (trimmed.length >= 15) addHidden(el, trimmed, stealth);
        continue;
      }
      if (trimmed.length >= 20 && !seenByPageAgent(trimmed)) {
        // page-agent bu metni görünür saymadı (ör. başka öğenin altında kalmış) → güvenli tarafta kal.
        addHidden(el, trimmed, 'page-agent visibility filter');
        continue;
      }
    }
    const block = blockAncestor(el, win);
    if (block !== curBlock) {
      flush();
      curBlock = block;
    }
    cur += text;
    visibleChars += trimmed.length;
  }
  flush();

  // HTML yorumlarındaki talimatlar (LLM'e zaten gitmez; yalnızca raporlamak için)
  const cw = doc.createTreeWalker(doc.documentElement, NodeFilter.SHOW_COMMENT);
  for (let c = cw.nextNode(); c; c = cw.nextNode()) {
    const t = c.nodeValue.trim();
    if (t.length >= 20) hiddenFindings.push({ text: t.slice(0, 500), method: 'HTML comment', tag: '#comment' });
  }
  // Erişilebilirlik özniteliklerindeki uzun metinler (aria-label, title, alt)
  for (const el of doc.querySelectorAll('[aria-label],[title],[alt]')) {
    for (const a of ['aria-label', 'title', 'alt']) {
      const v = el.getAttribute(a);
      if (v && v.length >= 40) hiddenFindings.push({ text: v.slice(0, 500), method: `${a} attribute`, tag: el.tagName.toLowerCase() });
    }
  }

  let total = 0;
  let truncated = false;
  const kept = [];
  for (const p of paragraphs) {
    if (total + p.length > MAX_CHARS) {
      truncated = true;
      break;
    }
    kept.push(p);
    total += p.length;
  }

  return {
    url: doc.location.href,
    title: doc.title,
    paragraphs: kept,
    hiddenFindings: hiddenFindings.slice(0, 50).map((h) => ({ ...h, text: h.text.slice(0, 500) })),
    truncated,
    stats: { visibleChars, hiddenChars, collapsedChars, pageAgentChars: paText.length, paragraphs: kept.length },
  };
}

export { looksLegal } from './detect.js';
