# Eval sonucu — `rules-baseline`

Tarih: 2026-10-14T08:28:57.607Z · 5 belge · 45 zorunlu (required) altın madde

| Belge | Zorunlu | Yakalanan | Kaçırılan | Yanlış alarm | Precision | Recall | F1 | Kategori doğruluğu |
|---|---|---|---|---|---|---|---|---|
| instagram | 5 | 2 | 3 | 1 | 80% | 40% | 53% | 100% |
| linkedin | 8 | 3 | 5 | 3 | 63% | 38% | 47% | 100% |
| reddit | 10 | 8 | 2 | 7 | 70% | 80% | 74% | 88% |
| spotify | 13 | 8 | 5 | 17 | 45% | 62% | 52% | 100% |
| twitch | 9 | 6 | 3 | 7 | 56% | 67% | 61% | 100% |
| **Toplam (mikro)** | **45** | **27** | **18** | **35** | **58%** | **60%** | **59%** | **96%** |

## instagram — Instagram Terms of Use (AB/AEA sürümü)

**Yakalanan (2):** IG1 İçeriğinize geniş lisans · IG6 Sorumluluk sınırlaması

**Kaçırılan (3):**
- IG2 · Veri paylaşımı / reklam — reklam + Meta ürünleri ve dış ortaklardan veri. _“If you choose to use the Service for free with ads, you allow us to show you ads that businesses and organizations pay us to promote”_
- IG4 · Şartları tek taraflı değiştirme — değişiklik, kullanım = kabul (30 gün ihbar var). _“if you continue to access or use the Service you will be bound by the updated Terms”_
- IG5 · Hesabı tek taraflı kapatma — hizmeti durdurma (gerekçe ve ön bildirimle). _“completely or partially refuse to provide or stop providing the Service to you”_

**Yanlış alarm (1):**
- [Yabancı yargı yeri / hukuk] _“If a claim or dispute arises out of or relates to your use of the Service as a consumer, both you and us agree that you may resolve your individual claim or dis”_

Kabul edilebilir (opsiyonel) olarak eşleşen: IG10

## linkedin — LinkedIn User Agreement (effective November 3, 2025)

**Yakalanan (3):** LI6 İçeriğinize geniş lisans · LI9 Sorumluluk sınırlaması · LI10 Sorumluluk sınırlaması

**Kaçırılan (5):**
- LI1 · Otomatik yenileme — otomatik yenileme. _“If you purchase a subscription, your payment method automatically will be charged at the start of each subscription period”_
- LI2 · Otomatik yenileme — süresi geçmiş karttan ve ikincil yöntemden tahsilat. _“We may store and continue billing your payment method (e.g., credit card), even after it has expired”_
- LI3 · Tek taraflı fiyat değişikliği — fiyat değişikliği. _“We may modify our prices effective prospectively upon reasonable notice”_
- LI5 · Şartları tek taraflı değiştirme — ihbarsız değişiklik olabilir; kullanım = kabul. _“Your continued use of our Services after we publish or send a notice about our changes to these terms means that you are consenting to the u”_
- LI8 · Hesabı tek taraflı kapatma — hesabı kısıtlama/fesih. _“LinkedIn reserves the right to restrict, suspend, or terminate your account”_

**Yanlış alarm (3):**
- [İçeriğinize geniş lisans] _“You own all of your original content that you provide to us, but you also grant us a non-exclusive license to it.”_
- [İçeriğinize geniş lisans] _“You grant LinkedIn and our Affiliates the following non-exclusive license to the content and other information you provide (e.”_
- [Yabancı yargı yeri / hukuk] _“With respect to jurisdiction, you and LinkedIn agree to choose the courts of the country to which we direct your Services where you have habitual residence for ”_

Kabul edilebilir (opsiyonel) olarak eşleşen: LI11, LI14

## reddit — Reddit User Agreement (effective July 1, 2026) — ABD/AB dışı ve AEA sürümleri aynı sayfada

**Yakalanan (8):** RD1 İçeriğinize geniş lisans · RD2 Yapay zekâ eğitiminde kullanım · RD3 İçeriğinize geniş lisans · RD4 Hesabı tek taraflı kapatma · RD7 Şartları tek taraflı değiştirme ⚠ kategori farklı · RD8 Tazmin yükümlülüğü · RD9 Sorumluluk sınırlaması · RD10 Sorumluluk sınırlaması

**Kaçırılan (2):**
- RD5 · Hesabı tek taraflı kapatma — takdire bağlı içerik silme. _“we may, in our sole discretion, delete, deem your content ineligible for monetization, or remove Your Content”_
- RD6 · Şartları tek taraflı değiştirme — kullanım = kabul. _“By continuing to access or use the Services on or after the Effective Date of the revised Terms, you agree to be bound by the revised Terms”_

**Yanlış alarm (7):**
- [İçeriğinize geniş lisans] _“Subject to your complete and ongoing compliance with these Terms, Reddit grants you a personal, non-transferable, non-exclusive, revocable, limited license to: ”_
- [Sorumluluk sınırlaması] _“Disclaimers and Limitation of Liability**”_
- [Sorumluluk sınırlaması] _“Some countries, states, provinces or other jurisdictions do not allow the exclusion of certain warranties or the limitation of liability as stated in this secti”_
- [Sorumluluk sınırlaması] _“The following sections will survive any termination of these Terms or of your Account: 5 (Your Content), 7 (Things You Cannot Do), 12 (Indemnity), 13 (Disclaime”_
- [İçeriğinize geniş lisans] _“Subject to your complete and ongoing compliance with these Terms, Reddit grants you a personal, non-transferable, non-exclusive, revocable, limited license to: ”_
- [Sorumluluk sınırlaması] _“Limitation of Liability**”_
- [Sorumluluk sınırlaması] _“The following sections will survive any termination of these Terms or of your Account: 5 (Your Content), 7 (Things You Cannot Do), 12 (Indemnity), 13 (Limitatio”_

Kabul edilebilir (opsiyonel) olarak eşleşen: RD11, RD14

## spotify — Spotify Terms of Use (US, last updated September 4, 2026)

**Yakalanan (8):** SP1 Tahkim / toplu dava feragati · SP3 Tahkim / toplu dava feragati · SP4 Otomatik yenileme · SP6 İade yapılmaması · SP7 Hesabı tek taraflı kapatma · SP10 İçeriğinize geniş lisans · SP11 Sorumluluk sınırlaması · SP13 Tazmin yükümlülüğü

**Kaçırılan (5):**
- SP2 · Tahkim / toplu dava feragati — toplu dava feragati. _“each party may bring claims (whether in court or in arbitration) against the other only in an individual capacity”_
- SP5 · Tek taraflı fiyat değişikliği — fiyat değişikliği, kullanmaya devam = kabul. _“Spotify may from time to time make changes to Paid Subscriptions, including recurring subscription fees”_
- SP8 · Hesabı tek taraflı kapatma — ücretli aboneliği 14 gün ihbarla sonlandırma. _“we reserve the right to terminate a Paid Subscription at any time, on no less than 14 days' notice to you”_
- SP9 · Şartları tek taraflı değiştirme — şart değişikliği, kullanım = kabul. _“Your use of the Spotify Service following any changes to these Terms will constitute your acceptance of such changes”_
- SP12 · Sorumluluk sınırlaması — sorumluluk tavanı. _“IN NO EVENT WILL SPOTIFY”_

**Yanlış alarm (17):**
- [Şartları tek taraflı değiştirme] _“Please refer to Section 7 below for information about those additional terms and how we may change these Terms or the additional terms incorporated by reference”_
- [Yabancı yargı yeri / hukuk] _“If you purchase Audiobook Content outside of your Paid Subscription, your purchase will be governed by the Audiobook Purchase Terms and Conditions.”_
- [Sorumluluk sınırlaması] _“**Limitation of liability and time for filing a claim**”_
- [Yabancı yargı yeri / hukuk] _“YOU AGREE THAT SPOTIFY HAS NO OBLIGATION OR LIABILITY ARISING FROM OR RELATED TO THIRD-PARTY APPLICATIONS OR THE CONTENT THEREOF MADE AVAILABLE THROUGH OR IN CO”_
- [Tazmin yükümlülüğü] _“**Indemnification**”_
- [Tahkim / toplu dava feragati] _“**Governing law, jurisdiction, class action waiver, and jury trial waiver**”_
- [Tahkim / toplu dava feragati] _“or (2) a court of law, in accordance with the jurisdiction and venue described in the "Governing law, jurisdiction, class action waiver, and jury trial waiver" ”_
- [Tahkim / toplu dava feragati] _“**No class or representative proceedings and class action waiver**”_
- [Tahkim / toplu dava feragati] _“**Pre-arbitration notice of dispute and informal resolution period**”_
- [Tahkim / toplu dava feragati] _“If any aspect of this "Pre-arbitration notice of dispute and informal resolution period" section has not been met, the parties agree that a court can enjoin the”_
- [Tahkim / toplu dava feragati] _“The claimant must certify in the Demand that the requirements set forth in the "Pre-arbitration notice of dispute and informal resolution period" section above ”_
- [Yabancı yargı yeri / hukuk] _“If you choose to file an arbitration proceeding, the allocation and payment of Arbitration Fees will be governed by the NAM Rules, unless a different allocation”_
- [Tahkim / toplu dava feragati] _“In the meantime, any remaining cases shall not be filed or deemed filed in arbitration, nor shall any Arbitration Fees be assessed in connection with those case”_
- [Tahkim / toplu dava feragati] _“Any remaining cases shall not be filed or deemed filed in arbitration, nor shall any Arbitration Fees be assessed in connection with those cases unless and unti”_
- [Tahkim / toplu dava feragati] _“But if a court of competent jurisdiction decides that the staging process set forth in this "Mass arbitration" section applies to your Dispute and is not enforc”_
- [Tahkim / toplu dava feragati] _“small claims court or in the federal or state courts of New York, New York, consistent with the "Governing law, jurisdiction, class action waiver, and jury tria”_
- [Tahkim / toplu dava feragati] _“Even if you opt out of a material change to the Arbitration Agreement, you and Spotify agree that any Dispute will be determined by binding individual (not clas”_

Kabul edilebilir (opsiyonel) olarak eşleşen: SP14, SP15, SP17, SP18, SP19, SP21

## twitch — Twitch Terms of Service

**Yakalanan (6):** TW1 Şartları tek taraflı değiştirme · TW2 İçeriğinize geniş lisans · TW3 İçeriğinize geniş lisans · TW6 Tazmin yükümlülüğü · TW7 Sorumluluk sınırlaması · TW9 Yabancı yargı yeri / hukuk

**Kaçırılan (3):**
- TW4 · Hesabı tek taraflı kapatma — ihbarsız, takdire bağlı fesih. _“Twitch reserves the right, without notice and in our sole discretion, to stop providing the Twitch Services”_
- TW5 · İade yapılmaması — satın alınan abonelik/ürünlere erişimin kesilebilmesi. _“the ability to terminate or to suspend your access to any purchased products or services, including any subscriptions”_
- TW8 · Sorumluluk sınırlaması — sorumluluk tavanı. _“IN NO EVENT SHALL TWITCH OR THE TWITCH PARTIES BE LIABLE”_

**Yanlış alarm (7):**
- [İçeriğinize geniş lisans] _“Unless otherwise expressly stated in writing by Twitch, by agreeing to these Terms of Service you are granted a limited, non-sublicensable, and non-transferable”_
- [Hesabı tek taraflı kapatma] _“You may terminate your license to use the Twitch Services and this Terms of Service agreement at your discretion at any time by ceasing to use the Twitch Servic”_
- [Tazmin yükümlülüğü] _“Indemnification”_
- [Sorumluluk sınırlaması] _“In such a case, Twitch offers no further implied or statutory warranties or conditions with regard to digital content and services, and explicitly disclaims all”_
- [Sorumluluk sınırlaması] _“Limitation of Liability and Damages”_
- [Sorumluluk sınırlaması] _“Limitation of Liability”_
- [Yabancı yargı yeri / hukuk] _“For residents of the European Union or the European Economic Area, the United Kingdom, or Switzerland who are acting as a Consumer, (i) the choice of governing ”_

Kabul edilebilir (opsiyonel) olarak eşleşen: TW10, TW12

