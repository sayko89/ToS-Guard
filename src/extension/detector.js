// Her sayfada çalışan çok küçük betik: yalnızca URL/başlık/başlıklara bakarak sayfanın
// kullanım koşulları / gizlilik / abonelik metni olup olmadığını tahmin eder.
// Hiçbir veriyi dışarı göndermez; yalnızca uzantı simgesine rozet koydurur.
import { looksLegal } from './lib/detect.js';

function check() {
  try {
    if (looksLegal(document)) chrome.runtime.sendMessage({ type: 'tg:legal-detected', title: document.title });
  } catch {
    /* uzantı yeniden yüklendiyse bağlam geçersiz olabilir */
  }
}
check();
// SPA'larda başlık sonradan değişebilir
let last = document.title;
new MutationObserver(() => {
  if (document.title !== last) {
    last = document.title;
    check();
  }
}).observe(document.querySelector('title') || document.documentElement, { childList: true, subtree: true, characterData: true });
