# Eval result: `rules-baseline`

Date: 2026-12-25T08:31:29.147Z · 5 documents · 45 required gold clauses

| Document | Required | Caught | Missed | False alarms | Precision | Recall | F1 | Category accuracy |
|---|---|---|---|---|---|---|---|---|
| instagram | 5 | 2 | 3 | 1 | 80% | 40% | 53% | 100% |
| linkedin | 8 | 3 | 5 | 3 | 63% | 38% | 47% | 100% |
| reddit | 10 | 8 | 2 | 7 | 70% | 80% | 74% | 88% |
| spotify | 13 | 8 | 5 | 17 | 45% | 62% | 52% | 100% |
| twitch | 9 | 6 | 3 | 7 | 56% | 67% | 61% | 100% |
| **Total (micro)** | **45** | **27** | **18** | **35** | **58%** | **60%** | **59%** | **96%** |

## instagram: Instagram Terms of Use (EU/EEA version)

**Caught (2):** IG1 Broad license to your content · IG6 Limitation of liability

**Missed (3):**
- IG2 · Data sharing / ads: ads + data from Meta products and outside partners. _“If you choose to use the Service for free with ads, you allow us to show you ads that businesses and organizations pay us to promote”_
- IG4 · Unilateral change of terms: changes; use = acceptance (30 days' notice). _“if you continue to access or use the Service you will be bound by the updated Terms”_
- IG5 · Unilateral account closure: stopping the service (with reason and notice). _“completely or partially refuse to provide or stop providing the Service to you”_

**False alarms (1):**
- [Foreign jurisdiction / law] _“If a claim or dispute arises out of or relates to your use of the Service as a consumer, both you and us agree that you may resolve your individual claim or dis”_

Matched acceptable (optional) clauses: IG10

## linkedin: LinkedIn User Agreement (effective November 3, 2025)

**Caught (3):** LI6 Broad license to your content · LI9 Limitation of liability · LI10 Limitation of liability

**Missed (5):**
- LI1 · Automatic renewal: automatic renewal. _“If you purchase a subscription, your payment method automatically will be charged at the start of each subscription period”_
- LI2 · Automatic renewal: billing an expired card and a secondary payment method. _“We may store and continue billing your payment method (e.g., credit card), even after it has expired”_
- LI3 · Unilateral price change: price change. _“We may modify our prices effective prospectively upon reasonable notice”_
- LI5 · Unilateral change of terms: changes possible without notice; use = acceptance. _“Your continued use of our Services after we publish or send a notice about our changes to these terms means that you are consenting to the u”_
- LI8 · Unilateral account closure: restricting or terminating the account. _“LinkedIn reserves the right to restrict, suspend, or terminate your account”_

**False alarms (3):**
- [Broad license to your content] _“You own all of your original content that you provide to us, but you also grant us a non-exclusive license to it.”_
- [Broad license to your content] _“You grant LinkedIn and our Affiliates the following non-exclusive license to the content and other information you provide (e.”_
- [Foreign jurisdiction / law] _“With respect to jurisdiction, you and LinkedIn agree to choose the courts of the country to which we direct your Services where you have habitual residence for ”_

Matched acceptable (optional) clauses: LI11, LI14

## reddit: Reddit User Agreement (effective July 1, 2026): the version for users outside the US/EU and the EEA version on one page

**Caught (8):** RD1 Broad license to your content · RD2 Use for AI training · RD3 Broad license to your content · RD4 Unilateral account closure · RD7 Unilateral change of terms ⚠ different category · RD8 Indemnification · RD9 Limitation of liability · RD10 Limitation of liability

**Missed (2):**
- RD5 · Unilateral account closure: discretionary content deletion. _“we may, in our sole discretion, delete, deem your content ineligible for monetization, or remove Your Content”_
- RD6 · Unilateral change of terms: use = acceptance. _“By continuing to access or use the Services on or after the Effective Date of the revised Terms, you agree to be bound by the revised Terms”_

**False alarms (7):**
- [Broad license to your content] _“Subject to your complete and ongoing compliance with these Terms, Reddit grants you a personal, non-transferable, non-exclusive, revocable, limited license to: ”_
- [Limitation of liability] _“Disclaimers and Limitation of Liability**”_
- [Limitation of liability] _“Some countries, states, provinces or other jurisdictions do not allow the exclusion of certain warranties or the limitation of liability as stated in this secti”_
- [Limitation of liability] _“The following sections will survive any termination of these Terms or of your Account: 5 (Your Content), 7 (Things You Cannot Do), 12 (Indemnity), 13 (Disclaime”_
- [Broad license to your content] _“Subject to your complete and ongoing compliance with these Terms, Reddit grants you a personal, non-transferable, non-exclusive, revocable, limited license to: ”_
- [Limitation of liability] _“Limitation of Liability**”_
- [Limitation of liability] _“The following sections will survive any termination of these Terms or of your Account: 5 (Your Content), 7 (Things You Cannot Do), 12 (Indemnity), 13 (Limitatio”_

Matched acceptable (optional) clauses: RD11, RD14

## spotify: Spotify Terms of Use (US, last updated September 4, 2026)

**Caught (8):** SP1 Arbitration / class waiver · SP3 Arbitration / class waiver · SP4 Automatic renewal · SP6 No refunds · SP7 Unilateral account closure · SP10 Broad license to your content · SP11 Limitation of liability · SP13 Indemnification

**Missed (5):**
- SP2 · Arbitration / class waiver: class action waiver. _“each party may bring claims (whether in court or in arbitration) against the other only in an individual capacity”_
- SP5 · Unilateral price change: price change, continued use = acceptance. _“Spotify may from time to time make changes to Paid Subscriptions, including recurring subscription fees”_
- SP8 · Unilateral account closure: ending a paid subscription with 14 days' notice. _“we reserve the right to terminate a Paid Subscription at any time, on no less than 14 days' notice to you”_
- SP9 · Unilateral change of terms: change of terms, use = acceptance. _“Your use of the Spotify Service following any changes to these Terms will constitute your acceptance of such changes”_
- SP12 · Limitation of liability: liability cap. _“IN NO EVENT WILL SPOTIFY”_

**False alarms (17):**
- [Unilateral change of terms] _“Please refer to Section 7 below for information about those additional terms and how we may change these Terms or the additional terms incorporated by reference”_
- [Foreign jurisdiction / law] _“If you purchase Audiobook Content outside of your Paid Subscription, your purchase will be governed by the Audiobook Purchase Terms and Conditions.”_
- [Limitation of liability] _“**Limitation of liability and time for filing a claim**”_
- [Foreign jurisdiction / law] _“YOU AGREE THAT SPOTIFY HAS NO OBLIGATION OR LIABILITY ARISING FROM OR RELATED TO THIRD-PARTY APPLICATIONS OR THE CONTENT THEREOF MADE AVAILABLE THROUGH OR IN CO”_
- [Indemnification] _“**Indemnification**”_
- [Arbitration / class waiver] _“**Governing law, jurisdiction, class action waiver, and jury trial waiver**”_
- [Arbitration / class waiver] _“or (2) a court of law, in accordance with the jurisdiction and venue described in the "Governing law, jurisdiction, class action waiver, and jury trial waiver" ”_
- [Arbitration / class waiver] _“**No class or representative proceedings and class action waiver**”_
- [Arbitration / class waiver] _“**Pre-arbitration notice of dispute and informal resolution period**”_
- [Arbitration / class waiver] _“If any aspect of this "Pre-arbitration notice of dispute and informal resolution period" section has not been met, the parties agree that a court can enjoin the”_
- [Arbitration / class waiver] _“The claimant must certify in the Demand that the requirements set forth in the "Pre-arbitration notice of dispute and informal resolution period" section above ”_
- [Foreign jurisdiction / law] _“If you choose to file an arbitration proceeding, the allocation and payment of Arbitration Fees will be governed by the NAM Rules, unless a different allocation”_
- [Arbitration / class waiver] _“In the meantime, any remaining cases shall not be filed or deemed filed in arbitration, nor shall any Arbitration Fees be assessed in connection with those case”_
- [Arbitration / class waiver] _“Any remaining cases shall not be filed or deemed filed in arbitration, nor shall any Arbitration Fees be assessed in connection with those cases unless and unti”_
- [Arbitration / class waiver] _“But if a court of competent jurisdiction decides that the staging process set forth in this "Mass arbitration" section applies to your Dispute and is not enforc”_
- [Arbitration / class waiver] _“small claims court or in the federal or state courts of New York, New York, consistent with the "Governing law, jurisdiction, class action waiver, and jury tria”_
- [Arbitration / class waiver] _“Even if you opt out of a material change to the Arbitration Agreement, you and Spotify agree that any Dispute will be determined by binding individual (not clas”_

Matched acceptable (optional) clauses: SP14, SP15, SP17, SP18, SP19, SP21

## twitch: Twitch Terms of Service

**Caught (6):** TW1 Unilateral change of terms · TW2 Broad license to your content · TW3 Broad license to your content · TW6 Indemnification · TW7 Limitation of liability · TW9 Foreign jurisdiction / law

**Missed (3):**
- TW4 · Unilateral account closure: discretionary termination without notice. _“Twitch reserves the right, without notice and in our sole discretion, to stop providing the Twitch Services”_
- TW5 · No refunds: access to purchased subscriptions or items can be cut off. _“the ability to terminate or to suspend your access to any purchased products or services, including any subscriptions”_
- TW8 · Limitation of liability: liability cap. _“IN NO EVENT SHALL TWITCH OR THE TWITCH PARTIES BE LIABLE”_

**False alarms (7):**
- [Broad license to your content] _“Unless otherwise expressly stated in writing by Twitch, by agreeing to these Terms of Service you are granted a limited, non-sublicensable, and non-transferable”_
- [Unilateral account closure] _“You may terminate your license to use the Twitch Services and this Terms of Service agreement at your discretion at any time by ceasing to use the Twitch Servic”_
- [Indemnification] _“Indemnification”_
- [Limitation of liability] _“In such a case, Twitch offers no further implied or statutory warranties or conditions with regard to digital content and services, and explicitly disclaims all”_
- [Limitation of liability] _“Limitation of Liability and Damages”_
- [Limitation of liability] _“Limitation of Liability”_
- [Foreign jurisdiction / law] _“For residents of the European Union or the European Economic Area, the United Kingdom, or Switzerland who are acting as a Consumer, (i) the choice of governing ”_

Matched acceptable (optional) clauses: TW10, TW12

