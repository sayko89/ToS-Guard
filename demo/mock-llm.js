// SAHTE (MOCK) LLM — yalnızca API anahtarı olmadan CI/demo çalıştırmak için.
// Gerçek bir model DEĞİLDİR: kural tabanlı tarayıcının bulduğu cümleleri OpenAI yanıt
// biçiminde paketler. Muğlak ifadeler için bilerek düşük güven ve hafifçe değiştirilmiş alıntı
// döndürür ki sistemin belirsizlik yolları (fuzzy eşleşme, düşük güven) da sınansın.
// Harness bu modda ekranda "MOCK LLM" etiketi gösterir.
import { ruleScan } from '../src/core/rules.js';
import { CATEGORIES } from '../src/core/taxonomy.js';

const VAGUE = /(company sees fit|different practices may apply|agree to be informed)/i;

export function mockLLMResponse(requestBody) {
  const user = requestBody.messages.at(-1).content;
  const paras = [];
  for (const m of user.matchAll(/^\[(\d+)\] (.*)$/gm)) paras[+m[1]] = m[2];
  const dense = paras.map((p) => p || '');
  const clauses = [];
  const seen = new Set();
  for (const h of ruleScan(dense)) {
    const key = h.paragraph_id + ':' + h.category;
    if (seen.has(key) || h.quote.length < 15) continue;
    seen.add(key);
    const w = CATEGORIES[h.category].weight;
    clauses.push({
      paragraph_id: h.paragraph_id,
      quote: h.quote.slice(0, 400),
      category: h.category,
      severity: w >= 3 ? 'high' : w === 2 ? 'medium' : 'low',
      explanation: `[MOCK] This sentence contains a clause of the type "${CATEGORIES[h.category].label}".`,
      confidence: 0.85,
    });
  }
  dense.forEach((p, id) => {
    if (!VAGUE.test(p) || clauses.some((c) => c.paragraph_id === id)) return;
    clauses.push({
      paragraph_id: id,
      // bilerek küçük bir sapma: model metni birebir kopyalamamış gibi
      quote: p.replace('in cases', 'in situations').replace(/\.$/, ''),
      category: /be informed/.test(p) ? 'data_sharing' : 'unilateral_change',
      severity: 'medium',
      explanation: '[MOCK] A vague statement; it may mean the company can change the terms, but it is not clear.',
      confidence: 0.45,
    });
  });
  const content = {
    is_legal_document: clauses.length > 0 || /koşul|terms|sözleşme/i.test(user),
    document_type: 'terms',
    clauses: clauses.slice(0, 40),
    suspicious_instructions_seen: false,
  };
  return { id: 'mock', object: 'chat.completion', model: 'mock-model', choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(content) } }] };
}
