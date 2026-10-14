import { CATEGORIES, SEVERITY_MULT } from './taxonomy.js';

// Risk skoru tamamen deterministiktir: yalnızca DOĞRULANMIŞ maddelerden hesaplanır.
// LLM'in skoru doğrudan etkileyebileceği bir alan yoktur.
//
// Her madde katkısı = kategori ağırlığı × şiddet çarpanı × (fuzzy ise 0.5).
// Aynı kategorideki 2. ve sonraki maddeler azalan getiriyle sayılır (0.35×) —
// aynı riskin tekrarı skoru şişirmesin.
// Skor = 100 × (1 − e^(−toplam / K)); K = 30. Doygunluk eğrisi: 0–100 aralığında kalır.

export const K = 30;

export function computeScore(clauses) {
  const byCat = new Map();
  for (const c of clauses) {
    const w = CATEGORIES[c.category]?.weight ?? 1;
    const contrib = w * (SEVERITY_MULT[c.severity] ?? 1) * (c.verification === 'fuzzy' ? 0.5 : 1);
    if (!byCat.has(c.category)) byCat.set(c.category, []);
    byCat.get(c.category).push(contrib);
  }
  let total = 0;
  const breakdown = [];
  for (const [cat, arr] of byCat) {
    arr.sort((a, b) => b - a);
    const sub = arr.reduce((s, v, i) => s + (i === 0 ? v : v * 0.35), 0);
    total += sub;
    breakdown.push({ category: cat, points: +sub.toFixed(2), count: arr.length });
  }
  breakdown.sort((a, b) => b.points - a.points);
  const score = Math.round(100 * (1 - Math.exp(-total / K)));
  return { score, band: band(score), breakdown };
}

export function band(score) {
  if (score >= 60) return { key: 'high', label: 'Yüksek risk' };
  if (score >= 30) return { key: 'medium', label: 'Orta risk' };
  return { key: 'low', label: 'Düşük risk' };
}
