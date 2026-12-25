import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeDocument, DISCLAIMER } from '../src/core/analyze.js';
import { CFG, llmReply, mockFetch, PARAGRAPHS } from './helpers.js';

const env = (clauses, extra = {}) => ({ is_legal_document: true, document_type: 'subscription', clauses, suspicious_instructions_seen: false, ...extra });
const clause = (paragraph_id, quote, category, severity = 'high', confidence = 0.9) => ({
  paragraph_id,
  quote,
  category,
  severity,
  confidence,
  explanation: 'Sade Türkçe açıklama metni.',
});

const GOOD = env([
  clause(1, 'Aboneliğiniz, siz iptal edene kadar her ay otomatik olarak yenilenir', 'auto_renewal'),
  clause(3, 'Ödenen ücretler, yürürlükteki mevzuatın zorunlu kıldığı haller dışında iade edilmez.', 'no_refund'),
  clause(5, 'dünya çapında, telifsiz, alt lisanslanabilir ve devredilebilir bir kullanım lisansı', 'content_license', 'medium', 0.8),
]);

test('mutlu yol: doğrulanmış maddeler, deterministik skor, uyarı metni', async () => {
  const f = mockFetch([llmReply(GOOD)]);
  const r = await analyzeDocument({ paragraphs: PARAGRAPHS, title: 'Akış+' }, CFG, { fetchImpl: f });
  assert.equal(r.clauses.length, 3);
  assert.ok(r.clauses.every((c) => c.verification === 'exact'));
  assert.ok(r.score > 0 && r.score <= 100);
  assert.equal(r.disclaimer, DISCLAIMER);
  assert.match(r.disclaimer, /not legal advice/);
  assert.equal(r.rejected.length, 0);
  assert.equal(f.calls[0].body.response_format.type, 'json_schema');
  assert.equal(f.calls[0].body.temperature, 0);
  // Aynı girdi → aynı skor
  const r2 = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: mockFetch([llmReply(GOOD)]) });
  assert.equal(r2.score, r.score);
});

test('alıntısız / uydurma iddia reddedilir ve skora girmez', async () => {
  const bad = env([
    ...GOOD.clauses,
    clause(2, 'Kişisel verileriniz reklam ortaklarımıza satılır ve süresiz saklanır.', 'data_sharing'),
  ]);
  const r = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: mockFetch([llmReply(bad)]) });
  assert.equal(r.rejected.length, 1);
  assert.equal(r.rejected[0].category, 'data_sharing');
  assert.ok(!r.clauses.some((c) => c.category === 'data_sharing'));
  const base = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: mockFetch([llmReply(GOOD)]) });
  assert.equal(r.score, base.score, 'reddedilen iddia skoru değiştirmemeli');
});

test('düşük güven ve bulanık alıntı → belirsiz bölümü', async () => {
  const d = env([
    clause(1, 'Aboneliğiniz, siz iptal edene kadar her ay otomatik olarak yenilenir', 'auto_renewal'),
    clause(4, 'Hesabınızı herhangi bir zamanda ve herhangi bir nedenle önceden bildirimde bulunmaksızın askıya alabilir veya kapatabiliriz', 'termination'),
    clause(6, 'Bize ulaşmak için destek@akis.example adresine yazabilirsiniz.', 'other', 'low', 0.3),
  ]);
  const r = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: mockFetch([llmReply(d)]) });
  assert.equal(r.clauses.length, 1);
  assert.equal(r.uncertain.length, 2);
  const fuzzy = r.uncertain.find((c) => c.category === 'termination');
  assert.equal(fuzzy.verification, 'fuzzy');
  assert.ok(PARAGRAPHS[4].includes(fuzzy.quote), 'gösterilen alıntı kaynaktan olmalı');
  assert.ok(fuzzy.uncertainReasons.length > 0);
});

test('şemaya uymayan yanıt: bir kez hata geri bildirimiyle yeniden denenir', async () => {
  const f = mockFetch([llmReply({ ...GOOD, risk_score: 0 }), llmReply(GOOD)]);
  const r = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: f });
  assert.equal(f.calls.length, 2);
  assert.match(f.calls[1].body.messages[1].content, /WAS INVALID/);
  assert.equal(r.clauses.length, 3);
});

test('geçersiz madde ayıklanır, geçerliler kurtarılır', async () => {
  const mixed = env([...GOOD.clauses, { ...clause(2, 'x'.repeat(30), 'auto_renewal'), confidence: 7 }]);
  const r = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: mockFetch([llmReply(mixed)]) });
  assert.equal(r.clauses.length, 3);
  assert.ok(r.rejected.some((x) => x.reason === 'does not follow the schema'));
});

test('sağlayıcı json_schema desteklemezse json_object moduna düşer', async () => {
  const f = mockFetch([{ status: 400, body: 'response_format json_schema not supported' }, llmReply('```json\n' + JSON.stringify(GOOD) + '\n```')]);
  const r = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: f });
  assert.equal(f.calls[1].body.response_format.type, 'json_object');
  assert.deepEqual(r.meta.modes, ['json_object']);
  assert.equal(r.clauses.length, 3);
});

test('LLM hatası: kapsam notu ve düşük güvenilirlik, sahte sonuç yok', async () => {
  const r = await analyzeDocument({ paragraphs: PARAGRAPHS }, CFG, { fetchImpl: mockFetch([{ status: 401, body: 'invalid key' }]) });
  assert.equal(r.clauses.length, 0);
  assert.equal(r.coverage.okChunks, 0);
  assert.equal(r.reliability.level, 'low');
  assert.ok(r.notes.some((n) => n.kind === 'coverage' && /could not be analyzed/.test(n.text)));
});

test('çok parçalı belge: her parça ayrı istek, paragraf numaraları korunur', async () => {
  const long = Array.from({ length: 40 }, (_, i) => `Madde ${i}: ` + 'Bu bir test cümlesidir ve kullanım koşullarına aittir. '.repeat(10));
  const f = mockFetch((call) => {
    const ids = [...call.body.messages[1].content.matchAll(/^\[(\d+)\]/gm)].map((m) => +m[1]);
    return llmReply(env([clause(ids[0], long[ids[0]].slice(0, 60), 'other', 'low', 0.9)]));
  });
  const r = await analyzeDocument({ paragraphs: long }, CFG, { fetchImpl: f, maxChunkChars: 3000 });
  assert.ok(f.calls.length > 1);
  assert.equal(r.coverage.chunks, f.calls.length);
  assert.equal(r.clauses.length, f.calls.length);
});
