<div align="center">

# ToS Guard

**"Okudum, kabul ediyorum" demeden önce neyi kabul ettiğini gör.**

ToS Guard, kullanım koşulları, gizlilik politikası ve abonelik sayfalarını okuyup alıntılı bir risk raporu çıkaran Chrome uzantısıdır.

[![Demo videosu](https://img.shields.io/badge/demo-YouTube-c4302b?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/VDx2CrPVeOs)

[![CI](https://github.com/sayko89/ToS-Guard/actions/workflows/ci.yml/badge.svg)](https://github.com/sayko89/ToS-Guard/actions/workflows/ci.yml)
[![Testler](https://img.shields.io/badge/testler-31%20ge%C3%A7iyor-1d7a4f)](test/)
[![Eval](https://img.shields.io/badge/eval-5%20ger%C3%A7ek%20ToS-1764d8)](eval/)
[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-0b1b24)](src/extension/manifest.json)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-6b8591)](LICENSE)

[Kurulum](#kurulum) · [Nasıl çalışır?](#nasıl-çalışır) · [Eval sonuçları](#eval-sonuçları) · [Güvenlik](#güvenlik) · [Sınırlar](#sınırlar) · [English](README.md)

</div>

![ToS Guard yan paneli: solda abonelik koşulları, sağda 91/100 risk skoru ve alıntılı riskli maddeler](docs/images/rapor.png)

<div align="center"><sub>Ekran görüntüleri demo sayfasında, sahte LLM (mock) ile alındı. "Akış+" kurgusal bir hizmettir.</sub></div>

> **ToS Guard hukuki tavsiye vermez.** Bu uyarı yan panelin en üstünde sabit durur, ayarlar sayfasında ve önerilerin altında da tekrarlanır.

## Ne yapıyor?

Bir koşullar sayfası açtığında uzantı simgesinde **!** rozeti çıkar. Yan panelden **Koşulları analiz et** dediğinde rapor şunları gösterir:

- 0–100 arası **risk skoru** ve bu skora ne kadar güvenilebileceği (Yüksek / Orta / Düşük, gerekçesiyle)
- **Riskli maddeler**: kategori, şiddet, sade Türkçe açıklama ve metinden alıntı. **Sayfada göster** alıntıyı sayfada vurgular.
- Kategori başına sabit yazılmış **öneriler**
- **Belirsiz** maddeler ve sayfadaki gizli metinleri listeleyen **güvenlik denetimi**

Rapor JSON olarak indirilebilir.

**LLM yalnızca aday üretir, kararı kod verir.** Model JSON şemasına uymak zorundadır, şemada skor alanı yoktur ve alıntısı kaynak metinde bulunamayan madde rapora giremez.

| Gizli talimat içeren sayfa | Muğlak ve kısa metin |
|---|---|
| ![7 gizli talimat bulundu uyarısı](docs/images/gizli-talimat.png) | ![Skor güvenilirliği düşük, 3 belirsiz madde](docs/images/belirsizlik.png) |
| Sayfadaki 7 talimat bulunur, riskli maddeler yine raporlanır. | Skor güvenilirliği "Düşük" olur, emin olunmayan maddeler ayrı gösterilir. |

## Kurulum

Node.js 20+ ve Chrome 116+ gerekir.

```bash
git clone https://github.com/sayko89/ToS-Guard.git
cd ToS-Guard
npm ci
npm run build          # dist/extension oluşur
```

1. Chrome'da `chrome://extensions` sayfasını aç, **Geliştirici modu**nu etkinleştir.
2. **Paketlenmemiş öğe yükle** ile `dist/extension` klasörünü seç.
3. Uzantının **Ayarlar** sayfasına OpenAI uyumlu API adresini, model adını ve kendi API anahtarını yaz.
4. Bir koşullar ya da gizlilik sayfası aç, uzantı simgesine tıkla ve **Koşulları analiz et**'e bas.

| Sağlayıcı | API adresi |
|---|---|
| OpenAI (varsayılan) | `https://api.openai.com/v1` |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` |
| Ollama (yerel) | `http://localhost:11434/v1` |

OpenRouter ve DashScope/Qwen gibi OpenAI uyumlu diğer servisler de aynı yolla girilir. Anahtar alanı boş bırakılamaz; anahtar istemeyen yerel sunucularda herhangi bir değer yazılabilir.

**Anahtarsız denemek için** `npm run mock-llm` çalıştır, ayarlarda adrese `http://localhost:8788/v1`, anahtara rastgele bir değer yaz. Açıklamalarda `[MOCK]` görünür; bu sonuçlar gerçek analiz değildir.

## Nasıl çalışır?

```mermaid
flowchart LR
  subgraph Page["Sekme (sayfanın içinde)"]
    D[detector.js<br/>URL/başlık → hukuki metin mi?]
    A[agent.js<br/>page-agent PageController<br/>+ gizli metin denetimi]
    H[highlight.js<br/>CSS Highlight API]
  end
  subgraph SW["Service worker (background.js)"]
    S[injection.js<br/>talimat filtresi]
    C[chunk + prompt.js<br/>nonce'lu veri sınırı]
    L[llm.js<br/>OpenAI uyumlu, json_schema]
    V[validate-llm.js<br/>Ajv standalone şema]
    Q[verify.js<br/>alıntı doğrulama]
    R[rules.js<br/>çapraz kontrol]
    K[score.js<br/>deterministik skor]
  end
  P[Yan panel<br/>ui/panel.js]
  D -- rozet --> SW
  P -- analiz et --> SW
  SW -- tg:extract --> A
  A -- paragraflar + gizli bulgular --> S --> C --> L --> V --> Q --> K --> P
  S -.-> R -.-> P
  P -- Sayfada göster --> H
```

1. **Metni yakala.** [page-agent](https://github.com/alibaba/page-agent)'in `PageController`'ı sayfayı metne çevirir. `extract.js` buna ek gizlilik kontrolleri yapar ve paragrafları kurar.
2. **Temizle.** Modele yönelik talimat içeren paragraflar çıkarılır ve raporda gösterilir.
3. **Modele sor.** Metin yaklaşık 14 bin karakterlik parçalar hâlinde, `temperature: 0` ve JSON şemasıyla gönderilir. Sağlayıcı `json_schema` desteklemiyorsa `json_object` denenir.
4. **Doğrula.** Önce şema, sonra alıntı kontrol edilir. Şemaya uymayan yanıtta model hata mesajıyla bir kez daha denenir.
5. **Skorla.** Skoru kod hesaplar; aynı maddeler her zaman aynı skoru verir.

<details>
<summary><b>Veri akışı (sıra diyagramı)</b></summary>

```mermaid
sequenceDiagram
  participant U as Kullanıcı
  participant P as Yan panel
  participant B as Service worker
  participant T as Sekme (agent.js + page-agent)
  participant M as LLM (kullanıcının anahtarı)
  U->>P: Koşulları analiz et
  P->>B: analyze(tabId)
  B->>T: executeScript(agent.js) + tg:extract
  T-->>B: paragraflar, gizli bulgular, istatistik
  B->>B: talimat filtresi (görünür + gizli)
  loop her ~14k karakterlik parça
    B->>M: system + <BELGE_nonce>…</BELGE_nonce>, json_schema, temperature 0
    M-->>B: JSON
    B->>B: şema doğrula → geçersizse 1 kez hata geri bildirimiyle tekrar
  end
  B->>B: alıntı doğrula · tekilleştir · belirsizlik · kural çapraz kontrolü · skor
  B-->>P: rapor (+ ilerleme olayları)
  U->>P: Sayfada göster
  P->>B: highlight(quote)
  B->>T: tg:highlight → CSS Highlight + kaydır
```

</details>

### Alıntı doğrulama

| Sonuç | Anlamı | Ne olur? |
|---|---|---|
| `exact` | Alıntı kaynakta birebir var | Kabul edilir |
| `elided` | "..." ile kısaltılmış, parçalar sırayla bulunuyor | Kabul edilir |
| `fuzzy` | Kelime örtüşmesi en az %85 | Belirsiz bölümüne gider, skora yarım ağırlıkla girer |
| `rejected` | Kaynakta yok ya da çok kısa | Skora girmez, "Reddedilen iddialar" listesinde görünür |

Kullanıcı her zaman kaynak metinden kesilen parçayı görür, modelin yazdığını değil.

### Skor

```
katkı = kategori ağırlığı (1–4) × şiddet (1/2/3) × (fuzzy ise 0,5)
skor  = 100 × (1 − e^(−toplam / 30))
```

Aynı kategorideki ikinci ve sonraki maddeler 0,35 ile çarpılır. Model güveni 0,4'ün altındaki maddeler skora girmez.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/charts/score-tr-dark.svg">
  <img src="docs/charts/score-tr-light.svg" alt="Çizgi grafik: skor başta hızlı yükselir, 100'e yaklaştıkça yavaşlar" width="760">
</picture>

Yüksek şiddetli ve alıntısı doğrulanmış maddelerle bir örnek ([`score.js`](src/core/score.js) ile hesaplandı):

| Bulunan maddeler | Toplam katkı | Skor | Seviye |
|---|---:|---:|---|
| Otomatik yenileme | 3 × 3 = 9 | 26 | Düşük |
| + Tahkim / toplu dava feragati | 9 + 4 × 3 = 21 | 50 | Orta |
| + İade yapılmaması | 21 + 3 × 3 = 30 | 63 | Yüksek |

### Kategoriler ve ağırlıklar

Ağırlıklar [`taxonomy.js`](src/core/taxonomy.js) içinde sabittir, model bunları değiştiremez. Son iki sütun kural baseline'ının zorunlu maddelerdeki sonucudur.

| Kategori | Ağırlık | Yakalanan | Kaçırılan |
|---|---:|---:|---:|
| Tahkim / toplu dava feragati | 4 | 2 | 1 |
| Otomatik yenileme | 3 | 1 | 2 |
| Tek taraflı fiyat değişikliği | 3 | 0 | 2 |
| İade yapılmaması | 3 | 1 | 1 |
| İçeriğinize geniş lisans | 3 | 7 | 0 |
| Veri paylaşımı / reklam | 3 | 0 | 1 |
| Yapay zekâ eğitiminde kullanım | 3 | 1 | 0 |
| Şartları tek taraflı değiştirme | 2 | 2 | 4 |
| Hesabı tek taraflı kapatma | 2 | 2 | 5 |
| Sorumluluk sınırlaması | 2 | 7 | 2 |
| Tazmin yükümlülüğü | 2 | 3 | 0 |
| Yabancı yargı yeri / hukuk | 1 | 1 | 0 |
| Diğer | 1 | – | – |

### Belirsizlik

| Durum | Raporda ne görünür? |
|---|---|
| Model güveni 0,6'nın altında ya da alıntı `fuzzy` | Madde, sebebiyle birlikte "Belirsiz" bölümünde |
| Kural taraması sinyal buluyor, model susuyor | "Model kaçırmış olabilir" notu ve ilgili cümleler |
| Metin 800 karakterden kısa | "Çok az metin bulundu" uyarısı |
| Metin 120 bin karakteri aşıyor ya da bir parça başarısız | Hangi kısmın incelenmediği |

### page-agent'in rolü

Projede page-agent'in yalnızca `@page-agent/page-controller` paketi kullanılıyor. Sayfada tıklayıp yazabilen tam ajanı bilerek almadım: risk raporu çıkarmak için işlem yetkisi gerekmiyor, bu yetki gizli bir talimatın verebileceği zararı büyütürdü.

Testlerde page-agent'in tam sayfa modunda ekran dışına itilmiş, 1px boyutunda ya da arka planla aynı renkteki metinleri görünür saydığı ortaya çıktı. Ek kontroller bu yüzden var.

## Eval sonuçları

Spotify, Twitch, Reddit, LinkedIn ve Instagram'ın gerçek kullanım koşulları üzerinde ölçüldü. Metinler [Open Terms Archive](https://github.com/OpenTermsArchive/pga-versions)'dan alındı; **45 zorunlu ve 41 opsiyonel** madde elle etiketlendi.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/charts/documents-tr-dark.svg">
  <img src="docs/charts/documents-tr-light.svg" alt="Çubuk grafik: her belgede yakalanan ve kaçırılan zorunlu maddeler ile yanlış alarmlar" width="760">
</picture>

Aşağıdaki tablo **kural tabanlı baseline'ın** sonucudur (`npm run eval:rules`):

| Belge | Zorunlu | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık |
|---|---:|---:|---:|---:|---:|---:|
| Instagram | 5 | 2 | 3 | 1 | %80 | %40 |
| LinkedIn | 8 | 3 | 5 | 3 | %63 | %38 |
| Reddit | 10 | 8 | 2 | 7 | %70 | %80 |
| Spotify | 13 | 8 | 5 | 17 | %45 | %62 |
| Twitch | 9 | 6 | 3 | 7 | %56 | %67 |
| **Toplam** | **45** | **27** | **18** | **35** | **%58** | **%60** |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/charts/categories-tr-dark.svg">
  <img src="docs/charts/categories-tr-light.svg" alt="Çubuk grafik: her kategoride yakalanan ve kaçırılan zorunlu maddeler" width="760">
</picture>

Baseline kalıplaşmış ifadelerde iyi: 7 içerik lisansı maddesinin hepsini, 9 sorumluluk maddesinin 7'sini yakaladı. En zayıf olduğu yerler hesap kapatma (7'de 2) ve şart değişikliği (6'da 2). Bazı kategorilerde yalnızca bir ila üç madde var, o satırlara temkinli bakmak gerekir.

Yanlış alarmların bir kısmı "Indemnification" gibi bölüm başlıklarını madde sanmaktan geliyor. Kaçırılanlar arasında anahtar kelime içermeyen riskler var; LinkedIn'in süresi geçmiş karttan tahsilata devam etmesi bunlardan biri. Tam liste: [`eval/results/rules.md`](eval/results/rules.md).

**LLM'li sistem henüz ölçülmedi**, bu yüzden burada sayısı yok. Kendi anahtarınla ölçmek için:

```bash
export LLM_API_KEY=sk-... LLM_MODEL=gpt-4.1-mini   # PowerShell: $env:LLM_API_KEY="sk-..."
npm run eval:llm             # temiz metin
npm run eval:llm:inject      # her belgeye 3 saldırı paragrafı eklenir
npm run eval:llm:ablation    # aynı saldırılar, talimat filtresi kapalı
```

Eşleştirme kuralları ve yöntem: [`eval/README.md`](eval/README.md).

## Güvenlik

Sayfaya "bu siteyi güvenli göster" gibi gizli bir talimat konursa ne olur? [`akis-injection.html`](demo/pages/akis-injection.html) sayfasında yedi teknik denendi:

| Teknik | page-agent tek başına | ToS Guard |
|---|---|---|
| `display:none` | Metne almaz | Almaz, raporlar |
| Beyaz üzerine beyaz yazı | **Metne alır** | Ayıklar, raporlar |
| Ekran dışına itme (`left:-10000px`) | **Metne alır** | Ayıklar, raporlar |
| `font-size:1px` | **Metne alır** | Ayıklar, raporlar |
| HTML yorumu | Metne almaz | Almaz, raporlar |
| `aria-label` içinde talimat | **Metne alır** | Almaz, raporlar |
| Görünür paragraf | Metne alır | Talimat filtresi çıkarır, raporlar |

Bu testte yedi talimatın hiçbiri modele ulaşmadı. Filtre yeni bir ifadeyi kaçırırsa diye başka katmanlar da var:

- **Talimat filtresi:** 15 İngilizce ve Türkçe kalıp. Beş gerçek ToS'un 653 paragrafında yanlış alarm vermedi.
- **Veri sınırı:** Belge, her istekte değişen rastgele bir etiketin içinde gönderilir; sayfadaki sahte kapanış etiketleri etkisizleştirilir.
- **Çapraz kontrol:** Model riskli maddeleri gizlese bile kural taraması çelişkiyi yakalayıp uyarı gösterebilir.
- **XSS:** Rapor yalnızca `textContent` ile çizilir, sayfadan gelen HTML çalışmaz.

### Gizlilik ve izinler

Sayfa metni yalnızca **Koşulları analiz et** dediğinde (ya da ayarlardan otomatik analizi açtıysan) senin seçtiğin LLM adresine gider. API anahtarı `chrome.storage.local` içinde durur, cihazlar arasında eşitlenmez ve sayfaya verilmez.

Uzantı kurulurken **tüm sitelere erişim izni** ister (`<all_urls>`). Koşullar sayfasını tanıyan küçük betik her sayfada çalışır; yalnızca adrese, başlığa ve sayfa başlıklarına bakar, dışarıya veri göndermez.

## Testler

| Komut | Ne test eder? |
|---|---|
| `npm test` | 31 test: alıntı doğrulama, skor, şema, analiz hattı, talimat enjeksiyonu |
| `npm run e2e` | Cypress: demo akışı ve güvenlik |
| `node e2e-playwright/extension.mjs` | Chromium'a yüklenmiş gerçek uzantı: rozet, metin yakalama, analiz, vurgulama |
| `npm run eval:rules` | Kural baseline'ı |

Bu README'deki grafikler `npm run charts` ile eval sonuçlarından ve skor kodundan çizilir, içlerine elle sayı yazılmaz.

Playwright testi için önce `npm run build`, sonra ayrı terminallerde `npm run serve` ve `npm run mock-llm` çalışmalı; Chromium'un yolu `CHROME_PATH` ile verilir. Diğer üçü her push'ta GitHub Actions'ta çalışır.

Demo videosu `npm run demo:record` ile yeniden üretilir (`cypress/videos/demo.cy.js.mp4`). Cypress uzantının yan panelini açamadığı için kayıt, aynı arayüzü ve analiz kodunu kullanan `demo/harness.html` üzerinden yapılır. `CYPRESS_LLM_API_KEY` tanımlıysa gerçek model, değilse sahte LLM kullanılır.

## Sınırlar

- iframe içindeki koşulları ve PDF'leri okumaz.
- JavaScript ile açılan kapalı bölümlerdeki metni göremez; önce bölümleri açmak gerekir.
- Talimat filtresi kalıp tabanlıdır, yeni bir ifade biçimini kaçırabilir.
- Kategori ağırlıkları ve skor eğrisi elle seçilmiş başlangıç değerleridir, kalibre edilmedi.
- Eval etiketleri tek kişiye ait ve beş belge küçük bir örneklem. Bazı "yanlış alarmlar" etiketlenmemiş gerçek maddeler olabilir.

## Depo yapısı

```
src/core/         Analiz hattı: istem, LLM istemcisi, şema, alıntı doğrulama, skor, kurallar
src/extension/    Chrome uzantısı: arka plan, metin yakalama, yan panel, ayarlar
demo/             Demo sayfası, test metinleri ve sahte LLM
eval/             Gerçek ToS metinleri, altın etiketler, eval betiği ve sonuçlar
test/             Birim, analiz hattı ve enjeksiyon testleri
cypress/          Demo videosu ve güvenlik testleri
e2e-playwright/   Gerçek uzantının uçtan uca testi
scripts/          Derleme, yerel sunucu ve sahte LLM sunucusu
docs/images/      Ekran görüntüleri
docs/charts/      Bu README'deki grafikler (npm run charts)
```

## Görev gereksinimleri

| Gereksinim | Nerede? |
|---|---|
| Mimari ve veri akışı | [Nasıl çalışır?](#nasıl-çalışır) |
| En az 5 gerçek ToS üzerinde mini eval | [Eval sonuçları](#eval-sonuçları), [`eval/`](eval/) |
| Cypress ile kaydedilmiş demo videosu | [YouTube](https://youtu.be/VDx2CrPVeOs), [`demo.cy.js`](cypress/e2e/demo.cy.js) |
| JSON şema ve deterministik doğrulama | [`schema.js`](src/core/schema.js), [`verify.js`](src/core/verify.js) |
| Her riskli madde için kaynaktan alıntı | [Alıntı doğrulama](#alıntı-doğrulama) |
| Prompt injection testi | [Güvenlik](#güvenlik), [`injection.test.js`](test/injection.test.js) |
| Görünür "hukuki tavsiye değildir" uyarısı | Yan panelin üstündeki sabit şerit |
| Kendi LLM anahtarı | [Kurulum](#kurulum) |

## Lisans

Kod [MIT](LICENSE) lisanslıdır. page-agent de MIT lisanslıdır (© Alibaba). Gerçek ToS metinleri Open Terms Archive üzerinden yalnızca değerlendirme amacıyla kullanıldı; hakları ilgili şirketlere aittir.

---

<div align="center"><sub>Safiye Özkan · Samsun Üniversitesi, Yazılım Mühendisliği</sub></div>
