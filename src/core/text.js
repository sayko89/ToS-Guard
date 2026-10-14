// Metin normalizasyonu ve indeks eşlemesi.
// Alıntı doğrulama normalize edilmiş metin üzerinde yapılır, ama kullanıcıya her zaman
// ORİJİNAL metinden kesilmiş parça gösterilir (map dizisi sayesinde).

const QUOTE_CHARS = /[‘’‚‛′´`]/g;
const DQUOTE_CHARS = /[“”„‟″«»]/g;
const DASH_CHARS = /[‐-―−]/g;
const ZERO_WIDTH = /[​-‍⁠﻿­]/g;

function normChar(ch) {
  let c = ch.normalize('NFKC');
  c = c.replace(ZERO_WIDTH, '');
  c = c.replace(QUOTE_CHARS, "'").replace(DQUOTE_CHARS, '"').replace(DASH_CHARS, '-');
  if (c === 'İ') return 'i';
  if (c === 'I') return 'i'; // Türkçe/İngilizce karışık metinde I→i (ı ayrı korunur)
  c = c.toLowerCase().replace(/̇/g, '');
  return c;
}

// Biçimlendirme gürültüsü sayılan karakterler (markdown vurguları vb.) atlanır.
const SKIP = new Set(['*', '_', '#', '\\', '|', '>']);

/**
 * Metni normalize eder; norm[i] karakterinin orijinal metindeki indeksini map[i] verir.
 * Ardışık boşluklar tek boşluğa indirilir.
 */
export function normalizeWithMap(str) {
  let norm = '';
  const map = [];
  let lastSpace = true;
  for (let i = 0; i < str.length; i++) {
    const raw = str[i];
    if (SKIP.has(raw)) continue;
    if (/\s/.test(raw)) {
      if (!lastSpace) {
        norm += ' ';
        map.push(i);
        lastSpace = true;
      }
      continue;
    }
    const c = normChar(raw);
    for (const cc of c) {
      norm += cc;
      map.push(i);
    }
    if (c.length) lastSpace = false;
  }
  if (norm.endsWith(' ')) {
    norm = norm.slice(0, -1);
    map.pop();
  }
  return { norm, map };
}

export function normalize(str) {
  return normalizeWithMap(str).norm;
}

export function tokens(str) {
  return normalize(str)
    .split(/[^\p{L}\p{N}']+/u)
    .filter((t) => t.length > 1);
}

/** Basit cümle bölücü (kural tabanlı tarayıcı ve enjeksiyon dedektörü için). */
export function splitSentences(paragraph) {
  const out = [];
  const re = /[^.!?;\n]+(?:[.!?;]+|$)/g;
  let m;
  while ((m = re.exec(paragraph))) {
    const s = m[0].trim();
    if (s.length > 3) out.push({ text: s, start: m.index + m[0].indexOf(s) });
  }
  return out;
}

/** Markdown'ı düz metne yakın hale getirir (eval verisi Open Terms Archive markdown'ıdır). */
export function markdownToParagraphs(md) {
  const text = md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*[=-]{3,}[ \t]*$/gm, '')
    .replace(/^[ \t]*#{1,6}[ \t]*/gm, '')
    .replace(/^[ \t]*(?:[*+-]|\d+\.)[ \t]+/gm, '')
    .replace(/\\([\\`*_{}\[\]()#+\-.!>])/g, '$1');
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter((p) => p.length > 0);
}

/** Paragrafları en fazla maxChars uzunluğunda parçalara böler (paragraf bütünlüğünü korur). */
export function chunkParagraphs(paragraphs, maxChars = 14000) {
  const chunks = [];
  let cur = [];
  let len = 0;
  paragraphs.forEach((p, id) => {
    const piece = p.length > maxChars ? p.slice(0, maxChars) : p;
    if (len + piece.length > maxChars && cur.length) {
      chunks.push(cur);
      cur = [];
      len = 0;
    }
    cur.push({ id, text: piece });
    len += piece.length + 8;
  });
  if (cur.length) chunks.push(cur);
  return chunks;
}
