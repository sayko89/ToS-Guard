// Hafif, yerel sayfa türü tahmini (detector.js her sayfada bunu çalıştırır).
/** Sayfa bir hukuki metin mi? (URL/başlık/başlıklar üzerinden hızlı ve yerel tahmin — LLM'siz) */
export function looksLegal(doc = document) {
  const hay = (doc.location.pathname + ' ' + doc.title + ' ' + [...doc.querySelectorAll('h1,h2')].slice(0, 5).map((h) => h.textContent).join(' ')).toLowerCase();
  return /(terms|conditions|tos\b|legal|privacy|policy|agreement|eula|subscription|kullan[ıi]m (ko[şs]ul|[şs]art)|gizlilik|s[öo]zle[şs]me|abonelik|[üu]yelik|kvkk|ayd[ıi]nlatma|[çc]erez)/i.test(hay);
}
