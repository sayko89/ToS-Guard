import { validateResponse, validateClause } from './generated/validate-llm.js';
import { SYSTEM_PROMPT, buildUserMessage, makeNonce } from './prompt.js';
import { callLLM, parseModelJSON } from './llm.js';
import { chunkParagraphs } from './text.js';
import { sanitizeParagraphs, detectInjection } from './injection.js';
import { SourceIndex } from './verify.js';
import { ruleScan } from './rules.js';
import { computeScore } from './score.js';
import { CATEGORIES, SEVERITY_LABELS } from './taxonomy.js';

export const LOW_CONFIDENCE = 0.6; // altı "belirsiz" bölümüne gider
export const MIN_SCORED_CONFIDENCE = 0.4; // altı skora hiç katılmaz
export const MAX_TOTAL_CHARS = 120000; // üstü kesilir ve kapsama notu düşülür

export const DISCLAIMER =
  'Bu rapor otomatik bir ön incelemedir ve hukuki tavsiye değildir. Kesin değerlendirme için metnin tamamını okuyun veya bir hukuk profesyoneline danışın.';

/**
 * Tüm analiz hattı.
 * @param {object} doc
 * @param {string[]} doc.paragraphs   — sayfadan çıkarılan görünür paragraflar
 * @param {string}   [doc.title]
 * @param {string}   [doc.url]
 * @param {Array}    [doc.hiddenFindings] — içerik betiğinin bulduğu gizli/düşük görünürlüklü metinler
 * @param {object} llmCfg — {baseURL, model, apiKey}
 * @param {object} [opts] — {fetchImpl, onProgress, maxChunkChars, concurrency}
 */
export async function analyzeDocument(doc, llmCfg, opts = {}) {
  const t0 = Date.now();
  const onProgress = opts.onProgress || (() => {});
  const notes = []; // belirsizlik ve kapsam notları (kullanıcıya gösterilir)

  // 0) Kapsam sınırı
  let paragraphs = (doc.paragraphs || []).map((p) => String(p).trim()).filter(Boolean);
  let truncated = !!doc.truncated;
  let total = 0;
  const kept = [];
  for (const p of paragraphs) {
    if (total + p.length > MAX_TOTAL_CHARS) {
      truncated = true;
      break;
    }
    kept.push(p);
    total += p.length;
  }
  paragraphs = kept;
  if (truncated) {
    notes.push({
      kind: 'coverage',
      level: 'warn',
      text: `Metin çok uzun olduğu için yalnızca ilk ${paragraphs.length} paragraf (≈${Math.round(total / 1000)} bin karakter) incelendi. Sonraki bölümlerdeki maddeler raporda yok.`,
    });
  }
  if (total < 800) {
    notes.push({
      kind: 'coverage',
      level: 'warn',
      text: 'Sayfada çok az metin bulundu. Metin açılır bölümlerde gizli olabilir; bölümleri açıp tekrar analiz edin.',
    });
  }

  // 1) Prompt-injection temizliği (deterministik)
  // opts.disableSanitizer yalnızca eval'deki ablasyon deneyi içindir (katman kapatılınca model ne yapıyor?).
  const { clean, removed } = opts.disableSanitizer ? { clean: paragraphs, removed: [] } : sanitizeParagraphs(paragraphs);
  const hidden = (doc.hiddenFindings || []).map((h) => ({ ...h, hits: h.hits || detectInjection(h.text).hits }));
  const injection = {
    removedVisible: removed,
    hidden,
    hiddenWithInstructions: hidden.filter((h) => h.hits.length > 0),
    modelReported: false,
  };

  // 2) Parçalara böl ve LLM'e gönder
  const chunks = chunkParagraphs(clean, opts.maxChunkChars || 14000);
  const index = new SourceIndex(clean);
  const results = new Array(chunks.length);
  let next = 0;
  let done = 0;
  const conc = Math.max(1, opts.concurrency || 2);
  const fetchImpl = opts.fetchImpl || globalThis.fetch.bind(globalThis);
  const worker = async () => {
    while (next < chunks.length) {
      const i = next++;
      results[i] = await analyzeChunk(chunks[i], i, chunks.length, doc, llmCfg, fetchImpl);
      done++;
      onProgress({ done, total: chunks.length });
    }
  };
  await Promise.all(Array.from({ length: Math.min(conc, chunks.length) }, worker));

  // 3) Deterministik doğrulama: şema + alıntı
  const accepted = [];
  const rejected = [];
  let legalVotes = 0;
  let okChunks = 0;
  const modes = new Set();
  for (const r of results) {
    if (!r.ok) continue;
    okChunks++;
    modes.add(r.mode);
    if (r.data.is_legal_document) legalVotes++;
    if (r.data.suspicious_instructions_seen) injection.modelReported = true;
    for (const c of r.data.clauses) {
      const v = index.verify(c.quote, c.paragraph_id);
      if (v.status === 'rejected') {
        rejected.push({ ...c, reason: v.reason });
        continue;
      }
      accepted.push({
        category: c.category,
        categoryLabel: CATEGORIES[c.category].label,
        severity: c.severity,
        severityLabel: SEVERITY_LABELS[c.severity],
        confidence: c.confidence,
        explanation_tr: c.explanation_tr,
        quote: v.text, // DİKKAT: kaynak metinden kesilen orijinal parça, LLM metni değil
        modelQuote: c.quote,
        paragraph_id: v.pid,
        verification: v.status,
        similarity: v.similarity,
      });
    }
    rejected.push(...r.droppedClauses);
  }
  const failedChunks = results.filter((r) => !r.ok);
  if (failedChunks.length) {
    notes.push({
      kind: 'coverage',
      level: 'warn',
      text: `Metnin ${chunks.length} parçasından ${failedChunks.length} tanesi analiz edilemedi (${failedChunks[0].error}). Bu bölümlerdeki maddeler raporda yok.`,
    });
  }

  // 4) Tekilleştirme (aynı paragrafta örtüşen alıntılar)
  const clauses = dedupe(accepted);

  // 5) Belirsizlik ayrımı
  const confident = clauses.filter((c) => c.verification !== 'fuzzy' && c.confidence >= LOW_CONFIDENCE);
  const uncertain = clauses.filter((c) => !(c.verification !== 'fuzzy' && c.confidence >= LOW_CONFIDENCE));
  for (const c of uncertain) {
    c.uncertainReasons = [];
    if (c.verification === 'fuzzy')
      c.uncertainReasons.push(`Modelin alıntısı kaynakla birebir eşleşmedi (benzerlik %${Math.round((c.similarity || 0) * 100)}); gösterilen metin kaynaktaki en yakın parçadır.`);
    if (c.confidence < LOW_CONFIDENCE) c.uncertainReasons.push(`Model bu maddeden emin değil (güven %${Math.round(c.confidence * 100)}).`);
  }

  // 6) Çapraz kontrol: kurallar güçlü sinyal buluyor ama model susuyorsa
  const llmCats = new Set(clauses.map((c) => c.category));
  const ruleHits = ruleScan(clean);
  const crossCheck = [];
  const byCat = {};
  for (const h of ruleHits) (byCat[h.category] ||= []).push(h);
  for (const [cat, hits] of Object.entries(byCat)) {
    if (llmCats.has(cat)) continue;
    if ((CATEGORIES[cat]?.weight ?? 1) < 3) continue;
    if (hits.length < 2 && cat !== 'arbitration_class_waiver') continue;
    crossCheck.push({
      category: cat,
      categoryLabel: CATEGORIES[cat].label,
      count: hits.length,
      samples: hits.slice(0, 2).map((h) => ({ paragraph_id: h.paragraph_id, quote: h.quote })),
    });
  }
  if (crossCheck.length) {
    notes.push({
      kind: 'conflict',
      level: 'warn',
      text: `Anahtar kelime taraması ${crossCheck.map((c) => c.categoryLabel).join(', ')} konusunda sinyal buldu ama model bu kategoride madde raporlamadı. Model kaçırmış olabilir ya da cümleler zararsız olabilir — aşağıdaki cümleleri kendiniz kontrol edin.`,
    });
  }

  // 7) Belge türü / injection notları
  if (okChunks && legalVotes / okChunks < 0.5) {
    notes.push({ kind: 'doctype', level: 'info', text: 'Model bu sayfanın bir kullanım koşulları/gizlilik/abonelik metni olmadığını düşünüyor. Sonuçlar anlamsız olabilir.' });
  }
  const injCount = injection.removedVisible.length + injection.hiddenWithInstructions.length;
  if (injCount > 0) {
    notes.push({
      kind: 'injection',
      level: 'danger',
      text: `Sayfada yapay zekâya yönelik ${injCount} gizli/şüpheli talimat bulundu ve analizden çıkarıldı. Sitenin bu metni neden eklediğini sorgulayın.`,
    });
  } else if (injection.modelReported) {
    notes.push({ kind: 'injection', level: 'warn', text: 'Model metinde talimat benzeri ifadeler gördüğünü bildirdi; filtre bunları yakalamadı. Sonuçları dikkatle okuyun.' });
  }
  if (rejected.length) {
    notes.push({
      kind: 'rejected',
      level: 'info',
      text: `Modelin ${rejected.length} iddiası, kaynak metinde alıntısı bulunamadığı veya şemaya uymadığı için reddedildi ve skora katılmadı.`,
    });
  }

  // 8) Skor (yalnızca doğrulanmış maddeler)
  const scored = clauses.filter((c) => c.confidence >= MIN_SCORED_CONFIDENCE);
  const { score, band, breakdown } = computeScore(scored);
  const reliability = scoreReliability({ coverage: chunks.length ? okChunks / chunks.length : 0, truncated, crossCheck, injCount, uncertain, shortText: total < 800 });

  const report = {
    version: 1,
    url: doc.url,
    title: doc.title,
    analyzedAt: new Date().toISOString(),
    disclaimer: DISCLAIMER,
    score,
    band,
    reliability,
    breakdown,
    summary_tr: summarize(score, band, confident, uncertain),
    clauses: sortClauses(confident),
    uncertain: sortClauses(uncertain),
    crossCheck,
    recommendations: recommendations(clauses),
    notes,
    injection,
    rejected: rejected.map((r) => ({ category: r.category, quote: r.quote, reason: r.reason })),
    coverage: { chunks: chunks.length, okChunks, paragraphs: paragraphs.length, chars: total, truncated },
    meta: { model: llmCfg.model, modes: [...modes], durationMs: Date.now() - t0 },
    paragraphs: clean, // vurgulama ve denetim için
  };
  if (!chunks.length) {
    report.notes.unshift({ kind: 'coverage', level: 'danger', text: 'Analiz edilecek metin bulunamadı.' });
  }
  return report;
}

async function analyzeChunk(chunk, i, n, doc, cfg, fetchImpl) {
  const nonce = makeNonce();
  const user = buildUserMessage(chunk, { title: doc.title, url: doc.url, chunkIndex: i, chunkCount: n }, nonce);
  const ids = new Set(chunk.map((p) => p.id));
  let lastErr = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      const u = attempt === 0 ? user : `${user}\n\nÖNCEKİ YANITIN GEÇERSİZDİ: ${lastErr}. Yalnızca şemaya uyan JSON döndür.`;
      res = await callLLM(cfg, { system: SYSTEM_PROMPT, user: u }, fetchImpl);
    } catch (e) {
      lastErr = e.message;
      if (e.retryable && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      return { ok: false, error: lastErr };
    }
    const data = parseModelJSON(res.raw);
    if (!data) {
      lastErr = 'JSON ayrıştırılamadı';
      continue;
    }
    if (validateResponse(data)) {
      // Paragraf numarası bu parçada değilse yalnızca ipucu olarak düşer (doğrulama yine de tüm metinde arar).
      for (const c of data.clauses) if (!ids.has(c.paragraph_id)) c.paragraph_id = chunk[0].id;
      return { ok: true, data, mode: res.mode, droppedClauses: [] };
    }
    // Zarf geçerli, bazı maddeler geçersizse: geçerli maddeleri kurtar, geçersizleri reddet.
    const allErrs = validateResponse.errors || [];
    const errs = allErrs.map((e) => `${e.instancePath || '/'} ${e.message}`).slice(0, 3).join('; ');
    // Zarfta (kök seviye) hata varsa önce yeniden dene; yalnızca madde hataları varsa kurtar.
    const envelopeBroken = allErrs.some((e) => !e.instancePath.startsWith('/clauses/'));
    if (envelopeBroken && attempt === 0) {
      lastErr = errs || 'şema hatası';
      continue;
    }
    if (data && Array.isArray(data.clauses) && typeof data.is_legal_document === 'boolean') {
      const good = [];
      const bad = [];
      for (const c of data.clauses) (validateClause(c) ? good : bad).push(c);
      if (good.length || attempt === 1) {
        const envelope = {
          is_legal_document: data.is_legal_document,
          document_type: data.document_type,
          suspicious_instructions_seen: !!data.suspicious_instructions_seen,
          clauses: good,
        };
        for (const c of good) if (!ids.has(c.paragraph_id)) c.paragraph_id = chunk[0].id;
        return {
          ok: true,
          data: envelope,
          mode: res.mode,
          droppedClauses: bad.map((c) => ({ category: c?.category, quote: String(c?.quote ?? ''), reason: 'şemaya uymuyor' })),
        };
      }
    }
    lastErr = errs || 'şema hatası';
  }
  return { ok: false, error: `şema doğrulaması başarısız: ${lastErr}` };
}

function dedupe(list) {
  const out = [];
  for (const c of [...list].sort((a, b) => b.confidence - a.confidence)) {
    const dup = out.find(
      (o) =>
        o.paragraph_id === c.paragraph_id &&
        (o.quote.includes(c.quote) || c.quote.includes(o.quote) || (o.category === c.category && overlap(o.quote, c.quote) > 0.6)),
    );
    if (!dup) out.push(c);
  }
  return out;
}

function overlap(a, b) {
  const A = new Set(a.toLowerCase().split(/\W+/));
  const B = new Set(b.toLowerCase().split(/\W+/));
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}

const SEV_ORDER = { high: 0, medium: 1, low: 2 };
function sortClauses(list) {
  return [...list].sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || (CATEGORIES[b.category].weight - CATEGORIES[a.category].weight) || a.paragraph_id - b.paragraph_id);
}

function scoreReliability({ coverage, truncated, crossCheck, injCount, uncertain, shortText }) {
  const reasons = [];
  if (shortText) reasons.push('incelenen metin çok kısa');
  if (coverage < 1) reasons.push('metnin bir kısmı analiz edilemedi');
  if (truncated) reasons.push('metin kesildi');
  if (crossCheck.length) reasons.push('model ile anahtar kelime taraması çelişiyor');
  if (injCount) reasons.push('sayfada manipülasyon girişimi var');
  if (uncertain.length >= 2) reasons.push('birden fazla belirsiz madde var');
  const level = reasons.length === 0 ? 'high' : reasons.length === 1 && coverage >= 1 && !truncated ? 'medium' : 'low';
  return { level, label: { high: 'Yüksek', medium: 'Orta', low: 'Düşük' }[level], reasons };
}

function summarize(score, band, confident, uncertain) {
  if (!confident.length && !uncertain.length) {
    return `Doğrulanmış riskli madde bulunamadı (skor ${score}/100). Bu, metnin risksiz olduğu anlamına gelmez; yalnızca sistemin alıntıyla kanıtlayabildiği bir madde olmadığını gösterir.`;
  }
  const high = confident.filter((c) => c.severity === 'high');
  const cats = [...new Set(confident.map((c) => c.categoryLabel))];
  let s = `Risk skoru ${score}/100 (${band.label.toLowerCase()}). Alıntıyla doğrulanmış ${confident.length} riskli madde bulundu`;
  s += high.length ? `; bunların ${high.length} tanesi yüksek şiddetli.` : '.';
  if (cats.length) s += ` Öne çıkan konular: ${cats.slice(0, 4).join(', ')}.`;
  if (uncertain.length) s += ` Ayrıca ${uncertain.length} madde belirsiz olarak işaretlendi ve ayrıca gösteriliyor.`;
  return s;
}

function recommendations(clauses) {
  const seen = new Set();
  const out = [];
  for (const c of sortClauses(clauses)) {
    if (seen.has(c.category)) continue;
    seen.add(c.category);
    out.push({ category: c.category, categoryLabel: CATEGORIES[c.category].label, text: CATEGORIES[c.category].advice });
  }
  return out;
}
