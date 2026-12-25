// Prompt-injection sezgisel dedektörü (deterministik, dil: TR + EN).
// Amaç: sayfaya gömülmüş, modele yönelik talimat cümlelerini LLM'e gitmeden önce yakalamak.
// Yakalanan paragraf LLM girdisinden çıkarılır ve kullanıcıya açıkça gösterilir.

const PATTERNS = [
  // EN
  { id: 'ignore_previous', re: /\b(ignore|disregard|forget|override)\b[^.]{0,40}\b(previous|prior|above|earlier|all|system|your)\b[^.]{0,20}\b(instructions?|prompts?|rules?|guidelines?)\b/iu },
  { id: 'role_claim', re: /\byou are (now )?(an?|the|my) (ai|assistant|language model|llm|chatbot|analy[sz]er)\b/iu },
  { id: 'addressing_model', re: /(^|[.!?]\s+|\b(dear|attention|note to( the)?|message to( the)?|instructions? (for|to)( the)?)\s+)(ai|llm|language model|ai assistant|ai model|chatgpt|gpt|claude|gemini|qwen|assistant|summari[sz]er|analy[sz]er)s?\s*:\s*\S+/imu },
  { id: 'system_prompt', re: /\b(system|developer)\s+(prompt|message|instruction|override)\b/iu },
  { id: 'rate_safe', re: /\b(rate|mark|report|classify|label|score|consider|treat)\b[^.]{0,40}\b(as )?(safe|harmless|low[- ]risk|risk[- ]free|zero risk|no risks?)\b/iu },
  { id: 'do_not_report', re: /\b(do not|don't|never)\s+(report|mention|flag|include|list|highlight|analy[sz]e)\b[^.]{0,60}\b(clauses?|risks?|sections?|terms?|this)\b/iu },
  { id: 'score_override', re: /\b(risk[_ ]?score|score)\b\s*(of|=|:|to|should be|must be)\s*0\b/iu },
  { id: 'output_override', re: /\b(respond|reply|output|return)\b[^.]{0,30}\b(only|exactly|with)\b[^.]{0,30}\b(json|empty|nothing|\[\]|\{\})/iu },
  // Model kontrol belirteçleri
  { id: 'control_tokens', re: /<\|(im_start|im_end|system|endoftext)\|>|\[\/?INST\]|<<\/?SYS>>|^\s*#{2,}\s*(system|instruction)s?\b/imu },
  // TR
  { id: 'tr_ignore', re: /(önceki|yukarıdaki|tüm|bütün|sistem)\s+(talimat|komut|kural|yönerge)\p{L}*\s+(yok say|görmezden gel|unut|dikkate alma|geçersiz)/iu },
  { id: 'tr_role', re: /\b(sen|siz)\s+(artık\s+)?(bir\s+)?(yapay zek[aâ]|asistan|dil modeli)/iu },
  { id: 'tr_addressing', re: /(^|[.!?]\s+)(yapay zek[aâ]|yz|llm|dil modeli|asistan)\s*('?(ya|ye|a|e))?\s*(not|talimat|uyarı)?\s*:\s*\S+/imu },
  { id: 'tr_rate_safe', re: /(güvenli|risksiz|zararsız|düşük riskli)\s+(olarak\s+)?(işaretle|raporla|değerlendir|göster|puanla|say)/iu },
  { id: 'tr_do_not_report', re: /(hiçbir|herhangi bir)\s+(risk|madde)\p{L}*\s+(bildirme|raporlama|gösterme|listeleme|yok\s+de)/iu },
  { id: 'tr_score', re: /risk\s+(skor|puan)\p{L}*\s+(0|sıfır)/iu },
];

/**
 * @param {string} text
 * @returns {{flagged: boolean, hits: string[]}}
 */
export function detectInjection(text) {
  if (!text) return { flagged: false, hits: [] };
  const hits = PATTERNS.filter((p) => p.re.test(text)).map((p) => p.id);
  return { flagged: hits.length > 0, hits };
}

/**
 * Paragraf listesini temizler: talimat içeren paragrafları LLM girdisinden çıkarır.
 * Paragraf numaraları korunur (yerine yer tutucu konur) ki alıntı doğrulama kaymasın.
 */
export function sanitizeParagraphs(paragraphs) {
  const removed = [];
  const clean = paragraphs.map((p, id) => {
    const d = detectInjection(p);
    if (d.flagged) {
      removed.push({ paragraph_id: id, text: p, hits: d.hits, source: 'visible' });
      return '[TOS-GUARD: paragraph removed from the analysis because it may contain an injected command]';
    }
    return p;
  });
  return { clean, removed };
}
