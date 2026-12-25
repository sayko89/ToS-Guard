import { normalizeWithMap, normalize, tokens } from './text.js';

// Alıntı doğrulama — tamamen deterministik.
// Kural: "Alıntısı olmayan iddia geçersizdir." LLM'in döndürdüğü alıntı kaynak metinde
// bulunamazsa madde REDDEDİLİR. Bulunursa kullanıcıya LLM'in yazdığı değil, kaynak
// metinden kesilmiş orijinal parça gösterilir.
//
// Durumlar:
//   exact   — normalize edilmiş alıntı paragrafta birebir geçiyor
//   elided  — alıntı "..." ile kısaltılmış; her parça (>=12 karakter) sırayla geçiyor
//   fuzzy   — birebir yok ama bir pencerede token örtüşmesi >= FUZZY_MIN (BELİRSİZ işaretlenir)
//   rejected — hiçbiri

export const FUZZY_MIN = 0.85;
const ELLIPSIS = /\s*(?:\.\.\.|…|\[\.\.\.\]|\(\.\.\.\))\s*/;

export class SourceIndex {
  /** @param {string[]} paragraphs — LLM'e gönderilen (temizlenmiş) paragraflar */
  constructor(paragraphs) {
    this.paragraphs = paragraphs;
    this.normed = paragraphs.map((p) => normalizeWithMap(p));
  }

  _findExact(nq, pid) {
    const order = pid != null && this.normed[pid] ? [pid, ...this.normed.keys()] : [...this.normed.keys()];
    for (const i of order) {
      const at = this.normed[i].norm.indexOf(nq);
      if (at >= 0) return { pid: i, start: at, end: at + nq.length };
    }
    return null;
  }

  _span(pid, nStart, nEnd) {
    const { map } = this.normed[pid];
    const s = map[nStart];
    const e = map[Math.max(nStart, nEnd - 1)] + 1;
    return { pid, start: s, end: e, text: this.paragraphs[pid].slice(s, e) };
  }

  /**
   * @param {string} quote
   * @param {number} [pidHint] — LLM'in verdiği paragraf numarası (yalnızca ipucu)
   */
  verify(quote, pidHint) {
    const nq = normalize(quote || '').replace(/^["'\s]+|["'\s]+$/g, '');
    if (nq.length < 12) return { status: 'rejected', reason: 'quote too short' };

    // 1) Birebir
    const hit = this._findExact(nq, pidHint);
    if (hit) return { status: 'exact', ...this._span(hit.pid, hit.start, hit.end), pidMismatch: hit.pid !== pidHint };

    // 2) "..." ile kısaltılmış alıntı
    if (ELLIPSIS.test(quote)) {
      const parts = quote.split(ELLIPSIS).map((p) => normalize(p)).filter((p) => p.length >= 12);
      if (parts.length >= 1) {
        for (const i of this.normed.keys()) {
          const n = this.normed[i].norm;
          let pos = 0;
          let first = -1;
          let last = -1;
          let ok = true;
          for (const part of parts) {
            const at = n.indexOf(part, pos);
            if (at < 0) {
              ok = false;
              break;
            }
            if (first < 0) first = at;
            last = at + part.length;
            pos = last;
          }
          if (ok) return { status: 'elided', ...this._span(i, first, last), pidMismatch: i !== pidHint };
        }
      }
    }

    // 3) Bulanık eşleşme (yalnızca ipucu verilen paragraf ve komşuları — yanlış eşleşmeyi azaltır)
    const qTok = tokens(quote);
    if (qTok.length >= 5) {
      const candidates = pidHint != null ? [pidHint - 1, pidHint, pidHint + 1] : [...this.normed.keys()];
      let best = null;
      for (const i of candidates) {
        if (!this.normed[i]) continue;
        const r = bestWindow(this.normed[i].norm, qTok);
        if (r && (!best || r.score > best.score)) best = { ...r, pid: i };
      }
      if (best && best.score >= FUZZY_MIN) {
        return { status: 'fuzzy', similarity: best.score, ...this._span(best.pid, best.start, best.end), pidMismatch: best.pid !== pidHint };
      }
      if (best) return { status: 'rejected', reason: `not found in the source (best similarity ${best.score.toFixed(2)})` };
    }
    return { status: 'rejected', reason: 'not found in the source' };
  }
}

// Paragraf içinde alıntı uzunluğunda kayan pencere; token kümesi örtüşmesi (alıntı tarafına göre).
function bestWindow(normPara, qTok) {
  const re = /[\p{L}\p{N}']+/gu;
  const words = [];
  let m;
  while ((m = re.exec(normPara))) if (m[0].length > 1) words.push({ w: m[0], s: m.index, e: m.index + m[0].length });
  if (!words.length) return null;
  const L = qTok.length;
  const need = new Map();
  for (const t of qTok) need.set(t, (need.get(t) || 0) + 1);
  let best = null;
  const win = Math.min(words.length, L);
  for (let i = 0; i + win <= words.length; i++) {
    const have = new Map();
    for (let j = i; j < i + win; j++) have.set(words[j].w, (have.get(words[j].w) || 0) + 1);
    let common = 0;
    for (const [t, c] of need) common += Math.min(c, have.get(t) || 0);
    const score = common / L;
    if (!best || score > best.score) best = { score, start: words[i].s, end: words[i + win - 1].e };
  }
  return best;
}
