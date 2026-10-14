import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, markdownToParagraphs, chunkParagraphs } from '../src/core/text.js';
import { SourceIndex } from '../src/core/verify.js';
import { computeScore } from '../src/core/score.js';
import { ruleScan } from '../src/core/rules.js';
import { validateResponse } from '../src/core/generated/validate-llm.js';
import { parseModelJSON } from '../src/core/llm.js';
import { PARAGRAPHS } from './helpers.js';

test('normalize: tipografik tırnak, tire, boşluk, büyük/küçük harf, İ', () => {
  assert.equal(normalize('  “İptal”  —  EDİLMEZ\n\n ’ok’ '), '"iptal" - edilmez \'ok\'');
  assert.equal(normalize('**Bold** _it_'), 'bold it');
});

test('markdownToParagraphs: link ve başlıkları temizler', () => {
  const p = markdownToParagraphs('Title\n=====\n\nSee [our policy](https://x.y) for *more*.\n\n*   item one');
  assert.deepEqual(p, ['Title', 'See our policy for *more*.', 'item one']);
});

test('chunkParagraphs paragraf numaralarını korur', () => {
  const chunks = chunkParagraphs(['a'.repeat(50), 'b'.repeat(50), 'c'.repeat(50)], 100);
  assert.deepEqual(chunks.map((c) => c.map((p) => p.id)), [[0], [1], [2]]);
});

test('verify: birebir alıntı kaynaktan kesilir (LLM yazımı değil)', () => {
  const idx = new SourceIndex(PARAGRAPHS);
  const v = idx.verify('aboneliğiniz, siz iptal edene kadar HER AY otomatik olarak yenilenir', 1);
  assert.equal(v.status, 'exact');
  assert.equal(v.pid, 1);
  assert.equal(v.text, 'Aboneliğiniz, siz iptal edene kadar her ay otomatik olarak yenilenir');
});

test('verify: yanlış paragraf ipucunu düzeltir', () => {
  const v = new SourceIndex(PARAGRAPHS).verify('Ödenen ücretler, yürürlükteki mevzuatın', 5);
  assert.equal(v.status, 'exact');
  assert.equal(v.pid, 3);
  assert.equal(v.pidMismatch, true);
});

test('verify: "..." ile kısaltılmış alıntı', () => {
  const v = new SourceIndex(PARAGRAPHS).verify('Ödenen ücretler, yürürlükteki ... haller dışında iade edilmez', 3);
  assert.equal(v.status, 'elided');
  assert.match(v.text, /^Ödenen ücretler.*iade edilmez$/);
});

test('verify: küçük farklılık → fuzzy (belirsiz), kaynak metin gösterilir', () => {
  const v = new SourceIndex(PARAGRAPHS).verify('Hesabınızı herhangi bir zamanda ve herhangi bir nedenle önceden bildirimde bulunmaksızın askıya alabilir veya kapatabiliriz', 4);
  assert.equal(v.status, 'fuzzy');
  assert.ok(v.similarity >= 0.85);
  assert.ok(PARAGRAPHS[4].includes(v.text));
});

test('verify: uydurma alıntı reddedilir', () => {
  const v = new SourceIndex(PARAGRAPHS).verify('Kişisel verileriniz reklam ortaklarımıza satılabilir ve süresiz saklanır.', 2);
  assert.equal(v.status, 'rejected');
});

test('verify: çok kısa alıntı reddedilir', () => {
  assert.equal(new SourceIndex(PARAGRAPHS).verify('iade', 3).status, 'rejected');
});

test('score: deterministik, sınırlı ve tekrar şişirmez', () => {
  const c = [
    { category: 'auto_renewal', severity: 'high', verification: 'exact' },
    { category: 'no_refund', severity: 'medium', verification: 'exact' },
  ];
  const a = computeScore(c);
  assert.deepEqual(a, computeScore(c));
  const many = computeScore(Array(20).fill({ category: 'auto_renewal', severity: 'high', verification: 'exact' }));
  assert.ok(many.score < 100 && many.score > a.score - 30);
  assert.equal(computeScore([]).score, 0);
  const fuzzy = computeScore([{ category: 'auto_renewal', severity: 'high', verification: 'fuzzy' }]);
  const exact = computeScore([{ category: 'auto_renewal', severity: 'high', verification: 'exact' }]);
  assert.ok(fuzzy.score < exact.score);
});

test('ruleScan Türkçe maddeleri yakalar', () => {
  const cats = new Set(ruleScan(PARAGRAPHS).map((h) => h.category));
  for (const c of ['auto_renewal', 'price_change', 'no_refund', 'termination', 'content_license']) assert.ok(cats.has(c), c);
});

test('şema: ek alan (ör. risk_score) içeren yanıt reddedilir', () => {
  const ok = { is_legal_document: true, document_type: 'terms', clauses: [], suspicious_instructions_seen: false };
  assert.equal(validateResponse(ok), true);
  assert.equal(validateResponse({ ...ok, risk_score: 0 }), false);
  assert.equal(validateResponse({ ...ok, clauses: [{ paragraph_id: 1, quote: 'x'.repeat(20), category: 'made_up', severity: 'high', explanation_tr: 'açıklama metni', confidence: 0.9 }] }), false);
});

test('parseModelJSON kod çitlerini ve ön metni tolere eder', () => {
  assert.deepEqual(parseModelJSON('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseModelJSON('Here: {"a":2} thanks'), { a: 2 });
  assert.equal(parseModelJSON('no json'), null);
});
