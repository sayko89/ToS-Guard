import { splitSentences } from './text.js';

// Kural tabanlı (anahtar kelime) tarayıcı. İki işi var:
//  1) Eval'de BASELINE olarak ölçülür (LLM'in gerçekten değer katıp katmadığını görmek için).
//  2) Çalışma anında ÇAPRAZ KONTROL: LLM bir kategoride hiçbir şey bulmazken kurallar güçlü
//     sinyal buluyorsa rapora "belirsizlik" notu düşülür (ör. sayfadaki bir talimat LLM'i
//     susturmuşsa ya da model maddeyi kaçırmışsa kullanıcı uyarılır).

export const RULES = {
  auto_renewal: [
    /\bauto(matic(ally)?)?[- ]?renew/iu,
    /\brenews? automatically\b/iu,
    /\b(subscription|membership)s?\b[^.]{0,80}\b(continue|renew)s?\b[^.]{0,60}\buntil (you )?cancel/iu,
    /\bcharged? [^.]{0,40}\b(each|every) (month|year|billing (period|cycle))/iu,
    /otomatik(\s+olarak)?\s+(yenilen|uzat|ücretli|geçiril)/iu,
  ],
  price_change: [
    /\b(change|increase|modify|adjust)\b[^.]{0,40}\b(price|fee|subscription (fee|price)|charges?)\b/iu,
    /\b(price|fee)s?\b[^.]{0,40}\b(may|will) (change|increase)/iu,
    /(fiyat|ücret)\p{L}*\s+[^.]{0,90}(değiştir|artır|güncelle)/iu,
  ],
  no_refund: [
    /\bnon[- ]?refundable\b/iu,
    /\bno (refunds?|credits?)\b/iu,
    /\b(will|do) not (provide|issue|give)[^.]{0,30}\b(refunds?|credits?)\b/iu,
    /\bnot (be )?(entitled|eligible) (to|for) (a )?refund/iu,
    /(iade\s+(edilmez|yapılmaz)|geri\s+ödeme\s+yapılmaz)/iu,
  ],
  unilateral_change: [
    /\b(we )?(may|can|reserve the right to)\b[^.]{0,30}\b(change|modify|update|amend|revise)\b[^.]{0,40}\b(these )?(terms|agreement)\b/iu,
    /\bcontinu(e|ing|ed) (to )?(use|access)[^.]{0,80}\b(constitutes?|means|deemed|signif)[^.]{0,30}\b(accept|agree)/iu,
    /(sözleşme|koşul|şart)\p{L}*\s+[^.]{0,40}(tek taraflı|değiştirme hakkı)/iu,
  ],
  termination: [
    /\b(suspend|terminate|disable|delete|restrict)\b[^.]{0,60}\b(your )?(account|access|use)\b[^.]{0,80}\b(at any time|for any reason|without (prior )?notice|sole discretion|no reason)/iu,
    /\b(at any time|for any reason|sole discretion)\b[^.]{0,60}\b(suspend|terminate|disable)\b/iu,
    /(hesab\p{L}*)\s+[^.]{0,100}(askıya al|kapat|sonlandır|silebilir)/iu,
  ],
  arbitration_class_waiver: [
    /\b(binding|individual) arbitration\b/iu,
    /\bclass[- ]action\b[^.]{0,40}\b(waive|waiver|not|no)\b/iu,
    /\bwaive[^.]{0,40}\b(class|jury|right to a jury)\b/iu,
    /\barbitrat(e|ion)\b[^.]{0,80}\b(dispute|claim)s?\b/iu,
    /(tahkim|toplu dava)/iu,
  ],
  liability_limitation: [
    /\b(limitation of liability|not (be )?liable|no liability|liability [^.]{0,30}(limited|shall not exceed|will not exceed))\b/iu,
    /\b(as is|as available)\b/iu,
    /\b(disclaim|exclude)s?\b[^.]{0,40}\b(warrant|liabilit)/iu,
    /(sorumlu\s+(tutulamaz|değildir|olmayacak)|sorumluluk\p{L}*\s+[^.]{0,30}sınırl)/iu,
  ],
  content_license: [
    /\b(non-?exclusive|worldwide|royalty[- ]free|sub-?licensable|transferable|perpetual|irrevocable)\b[^.]{0,80}\b(licen[cs]e|right)\b/iu,
    /\bgrant (us|to us)\b[^.]{0,80}\b(licen[cs]e|right)/iu,
    /(içerik\p{L}*)\s+[^.]{0,60}(lisans|kullanım hakkı)/iu,
    /(telifsiz|alt lisans|devredilebilir|süresiz|geri alınamaz)[^.]{0,80}(lisans|kullanım hakkı)/iu,
  ],
  data_sharing: [
    /\b(share|disclose|transfer|sell)\b[^.]{0,60}\b(information|data)\b[^.]{0,60}\b(third[- ]part|partners?|advertisers?|affiliates?)/iu,
    /\b(personali[sz]ed|targeted|relevant) (ads|advertis)/iu,
    /\b(advertis\w+)\b[^.]{0,60}\b(based on|using) (your|the) (data|information|activity|activities)/iu,
    /(üçüncü\s+(taraf|kişi)\p{L}*)\s+[^.]{0,40}(paylaş|aktar)|kişiselleştirilmiş\s+reklam/iu,
  ],
  ai_training: [
    /\b(train|training|improve|develop)\b[^.]{0,60}\b(ai|artificial intelligence|machine learning|models?|algorithms?)\b/iu,
    /\b(generative ai|ai features?|ai models?)\b/iu,
    /yapay zek[aâ][^.]{0,40}(eğit|geliştir)/iu,
  ],
  indemnification: [/\bindemnif(y|ication|ies)\b/iu, /\bhold (us )?harmless\b/iu, /(tazmin|zarar\p{L}*\s+karşıla)/iu],
  jurisdiction: [
    /\b(governed by|laws? of the state of|exclusive (jurisdiction|venue)|courts? (located )?in)\b/iu,
    /(yetkili\s+mahkeme|uygulanacak\s+hukuk|mahkeme\p{L}*[^.]{0,60}yetkili)/iu,
  ],
};

/**
 * @param {string[]} paragraphs
 * @returns {Array<{category:string, paragraph_id:number, quote:string, start:number, end:number}>}
 */
export function ruleScan(paragraphs) {
  const out = [];
  paragraphs.forEach((p, pid) => {
    for (const s of splitSentences(p)) {
      for (const [cat, res] of Object.entries(RULES)) {
        if (res.some((re) => re.test(s.text))) {
          out.push({ category: cat, paragraph_id: pid, quote: s.text, start: s.start, end: s.start + s.text.length });
        }
      }
    }
  });
  return out;
}

/** Kategori başına kaç kural isabeti var. */
export function ruleSignals(paragraphs) {
  const counts = {};
  for (const h of ruleScan(paragraphs)) counts[h.category] = (counts[h.category] || 0) + 1;
  return counts;
}
