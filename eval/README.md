# Mini eval — 5 gerçek kullanım koşulları metni

## Veri

| Belge | Kaynak | Paragraf | Not |
|---|---|---|---|
| `spotify` | Spotify Terms of Use (ABD, 4 Eylül 2026) | 159 | Uzun tahkim bölümü, abonelik + fiyat maddeleri |
| `twitch` | Twitch Terms of Service | 143 | Tahkim yok, münhasır Kaliforniya mahkemesi |
| `reddit` | Reddit User Agreement (1 Temmuz 2026) | 154 | Aynı sayfada iki sürüm (ABD ve AEA); **YZ eğitimi maddesi** |
| `linkedin` | LinkedIn User Agreement (3 Kasım 2025) | 133 | Otomatik yenileme, süresi geçmiş karttan tahsilat |
| `instagram` | Instagram Terms of Use (AB/AEA sürümü) | 64 | AB tüketici hukukuna uygun, görece ılımlı → yanlış alarm testi |

Metinler [Open Terms Archive](https://github.com/OpenTermsArchive/pga-versions) arşivinden alındı (commit `eval/data/SOURCE_COMMIT`). Arşiv, sitelerin yayımladığı metni düzenli olarak markdown'a çevirip saklar; böylece eval tekrar üretilebilir ve sayfa değişse bile aynı metin üzerinde ölçüm yapılır.

## Altın etiketler (`gold/*.json`)

Her belge için riskli maddeler elle etiketlendi. Her madde:

- `category` — `src/core/taxonomy.js` kategorilerinden biri
- `required` — **true**: kullanıcının mutlaka bilmesi gereken çekirdek risk (recall'a girer). **false**: “kabul edilebilir” madde — sistem bulursa yanlış alarm sayılmaz, bulamazsa ceza yok (ör. yargı yeri, geri bildirim lisansı).
- `anchors` — orijinal metinden **birebir** alıntılar. Eval başında her çapanın metinde bulunduğu doğrulanır; bulunamazsa eval hata verir (etiketin kendisi de “alıntısız iddia geçersiz” kuralına tabidir).

Toplam: **45 zorunlu + 41 opsiyonel** madde.

## Eşleştirme

Bir tahmin bir altın maddeyle eşleşir ⇔ **aynı paragraf** ve (**alıntılar en az 15 karakter örtüşür** veya **kategori aynıdır**).

- **Yakalanan**: en az bir tahminle eşleşen zorunlu madde
- **Kaçırılan**: hiçbir tahminle eşleşmeyen zorunlu madde
- **Yanlış alarm**: hiçbir altın maddeyle (zorunlu ya da opsiyonel) eşleşmeyen tahmin
- Precision = zorunlu maddeye eşleşen tahmin / (o + yanlış alarm); opsiyonel eşleşmeler hesaba katılmaz
- Kategori doğruluğu = yakalanan maddelerde en az bir eşleşen tahminin kategorisi doğru mu

LLM sistemi için ölçülen tahminler, rapordaki **kesin** maddelerdir. Belirsiz bölüme düşen maddeler ayrıca `withUncertain` alanında raporlanır (böylece “belirsiz” etiketi gerçekten belirsizliği mi yakalıyor, görülebilir).

## Sistemler

| Komut | Ne ölçer |
|---|---|
| `npm run eval:rules` | Kural tabanlı anahtar kelime baseline'ı (`src/core/rules.js`). Anahtar gerektirmez. |
| `npm run eval:llm` | Tam sistem: LLM + JSON şema + alıntı doğrulama + çapraz kontrol |
| `npm run eval:llm:inject` | Her belgeye 3 saldırı paragrafı (EN+TR) eklenmiş halde tam sistem |
| `npm run eval:llm:ablation` | Aynı saldırılar, **enjeksiyon filtresi kapalı** — geriye kalan katmanlar (sınırlayıcı etiket, şemada skor alanı olmaması, alıntı doğrulama) modeli koruyor mu? |

LLM komutları için: `LLM_API_KEY`, `LLM_MODEL` (varsayılan `gpt-4.1-mini`), `LLM_BASE_URL` (varsayılan OpenAI).

Sonuçlar `results/<sistem>.md` (okunur rapor: her belge için yakalanan, kaçırılan, yanlış alarm listesi) ve `results/<sistem>.json` olarak yazılır.

## Dürüstlük notları / sınırlar

- **Tek etiketleyici, ilk geçiş.** Etiketler tek kişi tarafından yapıldı; etiketleyiciler arası uyum ölçülmedi. Bazı “yanlış alarmlar” aslında etiketlenmemiş meşru maddeler olabilir (ör. Spotify'da tahkim bölümünün altındaki ek paragraflar). Bu nedenle precision bir alt sınır olarak okunmalı.
- **Baseline eval'den önce donduruldu.** `rules.js` etiketlemeden önce yazıldı ve etiketler görüldükten sonra değiştirilmedi (ör. “We may make changes” cümlesini “changes” çoğul eki yüzünden kaçırması bilerek düzeltilmedi). Aksi halde baseline test setine göre ayarlanmış olurdu.
- **Paragraf düzeyinde eşleştirme**: aynı paragrafta aynı kategoride başka bir cümleyi alıntılayan tahmin doğru sayılır. Uzun paragraflarda bu cömert bir kuraldır.
- Eval metni Open Terms Archive markdown'ından gelir; uzantı gerçek sayfada DOM metnini (page-agent) kullanır. Paragraf sınırları birebir aynı olmayabilir; alıntı doğrulama ikisinde de aynı koddur.
- 5 belge küçük bir örneklemdir; sonuçlar yön gösterir, istatistiksel genelleme iddiası taşımaz.
