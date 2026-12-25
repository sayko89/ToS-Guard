<div align="center">

# ToS Guard

**See what you are agreeing to before you click "I agree".**

ToS Guard is a Chrome extension that reads terms of service, privacy policies and subscription terms, and turns them into a risk report backed by quotes.

[![Demo video](https://img.shields.io/badge/demo-YouTube-c4302b?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/VDx2CrPVeOs)

[![CI](https://github.com/sayko89/ToS-Guard/actions/workflows/ci.yml/badge.svg)](https://github.com/sayko89/ToS-Guard/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-31%20passing-1d7a4f)](test/)
[![Eval](https://img.shields.io/badge/eval-5%20real%20ToS-1764d8)](eval/)
[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-0b1b24)](src/extension/manifest.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-6b8591)](LICENSE)

[Setup](#setup) · [How it works](#how-it-works) · [Eval results](#eval-results) · [Security](#security) · [Limitations](#limitations) · [Türkçe](README.tr.md)

</div>

![ToS Guard side panel: subscription terms on the left, a 91/100 risk score and quoted risky clauses on the right](docs/images/rapor.png)

<div align="center"><sub>Screenshots were taken on the demo page with a mock LLM. "Akış+" is a fictional service. The extension's interface and reports are in Turkish.</sub></div>

> **ToS Guard does not give legal advice.** This notice stays fixed at the top of the side panel and is repeated on the settings page and under the recommendations.

## What it does

When you open a terms page, a **!** badge appears on the extension icon. Press **Koşulları analiz et** (Analyze the terms) in the side panel and the report shows:

- A **risk score** from 0 to 100, and how far you can trust it (high / medium / low, with reasons)
- **Risky clauses**: category, severity, a plain Turkish explanation and a quote from the text. **Sayfada göster** (Show on page) highlights the quote on the page.
- **Recommendations**, written in advance for each category
- **Uncertain** clauses, and a **security check** that lists hidden text on the page

The report can be downloaded as JSON.

**The LLM only proposes; the code decides.** The model has to follow a JSON schema, the schema has no score field, and a clause whose quote cannot be found in the source text never enters the report.

| Page with hidden instructions | Vague, short text |
|---|---|
| ![Warning: 7 hidden instructions found](docs/images/gizli-talimat.png) | ![Low score reliability, 3 uncertain clauses](docs/images/belirsizlik.png) |
| All 7 instructions on the page are found, and the risky clauses are still reported. | Score reliability drops to low, and the clauses it is unsure about are shown separately. |

## Setup

You need Node.js 20+ and Chrome 116+.

```bash
git clone https://github.com/sayko89/ToS-Guard.git
cd ToS-Guard
npm ci
npm run build          # creates dist/extension
```

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Click **Load unpacked** and select the `dist/extension` folder.
3. On the extension's settings page (**Ayarlar**), enter an OpenAI-compatible API address, a model name and your own API key.
4. Open a terms or privacy page, click the extension icon and press **Koşulları analiz et**.

| Provider | API address |
|---|---|
| OpenAI (default) | `https://api.openai.com/v1` |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` |
| Ollama (local) | `http://localhost:11434/v1` |

Other OpenAI-compatible services such as OpenRouter and DashScope/Qwen are entered the same way. The key field cannot be empty; for local servers that need no key, type any value.

**To try it without a key,** run `npm run mock-llm`, then set the address to `http://localhost:8788/v1` and the key to any value. Explanations are marked `[MOCK]`; these results are not a real analysis.

## How it works

```mermaid
flowchart LR
  subgraph Page["Tab (inside the page)"]
    D[detector.js<br/>URL/title → legal text?]
    A[agent.js<br/>page-agent PageController<br/>+ hidden text checks]
    H[highlight.js<br/>CSS Highlight API]
  end
  subgraph SW["Service worker (background.js)"]
    S[injection.js<br/>instruction filter]
    C[chunk + prompt.js<br/>data boundary with nonce]
    L[llm.js<br/>OpenAI-compatible, json_schema]
    V[validate-llm.js<br/>Ajv standalone schema]
    Q[verify.js<br/>quote verification]
    R[rules.js<br/>cross-check]
    K[score.js<br/>deterministic score]
  end
  P[Side panel<br/>ui/panel.js]
  D -- badge --> SW
  P -- analyze --> SW
  SW -- tg:extract --> A
  A -- paragraphs + hidden findings --> S --> C --> L --> V --> Q --> K --> P
  S -.-> R -.-> P
  P -- show on page --> H
```

1. **Capture the text.** The `PageController` from [page-agent](https://github.com/alibaba/page-agent) turns the page into text. `extract.js` adds its own hidden-text checks and builds the paragraphs.
2. **Clean it.** Paragraphs that contain instructions aimed at the model are removed and shown in the report.
3. **Ask the model.** The text is sent in chunks of about 14,000 characters with `temperature: 0` and a JSON schema. If the provider does not support `json_schema`, `json_object` is tried.
4. **Verify.** The schema is checked first, then the quotes. If a response breaks the schema, the model gets the error message and one more try.
5. **Score.** The code computes the score; the same clauses always give the same score.

<details>
<summary><b>Data flow (sequence diagram)</b></summary>

```mermaid
sequenceDiagram
  participant U as User
  participant P as Side panel
  participant B as Service worker
  participant T as Tab (agent.js + page-agent)
  participant M as LLM (user's own key)
  U->>P: Analyze the terms
  P->>B: analyze(tabId)
  B->>T: executeScript(agent.js) + tg:extract
  T-->>B: paragraphs, hidden findings, stats
  B->>B: instruction filter (visible + hidden)
  loop each chunk of ~14k characters
    B->>M: system + <BELGE_nonce>…</BELGE_nonce>, json_schema, temperature 0
    M-->>B: JSON
    B->>B: validate schema → if invalid, retry once with the error
  end
  B->>B: verify quotes · deduplicate · uncertainty · rule cross-check · score
  B-->>P: report (+ progress events)
  U->>P: Show on page
  P->>B: highlight(quote)
  B->>T: tg:highlight → CSS Highlight + scroll
```

</details>

### Quote verification

| Result | Meaning | What happens |
|---|---|---|
| `exact` | The quote is in the source word for word | Accepted |
| `elided` | Shortened with "...", and the parts appear in order | Accepted |
| `fuzzy` | At least 85% word overlap | Goes to the uncertain section and counts at half weight |
| `rejected` | Not in the source, or too short | Not scored; listed under rejected claims |

The user always sees the passage cut from the source text, never the model's version of it.

### Score

```
contribution = category weight (1–4) × severity (1/2/3) × (0.5 if fuzzy)
score        = 100 × (1 − e^(−total / 30))
```

The second and later clauses in the same category are multiplied by 0.35. Clauses with model confidence below 0.4 are not scored.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/charts/score-en-dark.svg">
  <img src="docs/charts/score-en-light.svg" alt="Line chart: the score rises quickly at first and flattens as it approaches 100" width="760">
</picture>

An example with high-severity clauses and verified quotes, computed with [`score.js`](src/core/score.js):

| Clauses found | Total contribution | Score | Band |
|---|---:|---:|---|
| Automatic renewal | 3 × 3 = 9 | 26 | Low |
| + Arbitration / class waiver | 9 + 4 × 3 = 21 | 50 | Medium |
| + No refunds | 21 + 3 × 3 = 30 | 63 | High |

### Categories and weights

The weights are fixed in [`taxonomy.js`](src/core/taxonomy.js); the model cannot change them. The last two columns show how the rule baseline did on the required clauses.

| Category | Weight | Caught | Missed |
|---|---:|---:|---:|
| Arbitration / class waiver | 4 | 2 | 1 |
| Automatic renewal | 3 | 1 | 2 |
| Unilateral price change | 3 | 0 | 2 |
| No refunds | 3 | 1 | 1 |
| Broad license to your content | 3 | 7 | 0 |
| Data sharing / ads | 3 | 0 | 1 |
| Use for AI training | 3 | 1 | 0 |
| Unilateral change of terms | 2 | 2 | 4 |
| Unilateral account closure | 2 | 2 | 5 |
| Limitation of liability | 2 | 7 | 2 |
| Indemnification | 2 | 3 | 0 |
| Foreign jurisdiction / law | 1 | 1 | 0 |
| Other | 1 | – | – |

### Uncertainty

| Situation | What the report shows |
|---|---|
| Model confidence below 0.6, or a `fuzzy` quote | The clause in the uncertain section, with the reason |
| The rule scan finds a signal but the model is silent | A "the model may have missed this" note with the sentences |
| Text shorter than 800 characters | A "very little text found" warning |
| Text over 120,000 characters, or a failed chunk | A note on which part was not analyzed |

### The role of page-agent

The project uses only the `@page-agent/page-controller` package. I left out the full agent, which can click and type on a page, on purpose: a risk report does not need that permission, and it would increase the damage a hidden instruction could do.

Tests showed that in full-page mode page-agent treats text as visible when it is pushed off screen, set to 1px, or given the same color as the background. That is why the extra checks exist.

## Eval results

Measured on the real terms of Spotify, Twitch, Reddit, LinkedIn and Instagram. The texts come from the [Open Terms Archive](https://github.com/OpenTermsArchive/pga-versions); **45 required and 41 optional** clauses were labeled by hand.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/charts/documents-en-dark.svg">
  <img src="docs/charts/documents-en-light.svg" alt="Bar chart: required clauses caught and missed, and false alarms, for each document" width="760">
</picture>

This table shows the **rule-based baseline** (`npm run eval:rules`):

| Document | Required | Caught | Missed | False alarms | Precision | Recall |
|---|---:|---:|---:|---:|---:|---:|
| Instagram | 5 | 2 | 3 | 1 | 80% | 40% |
| LinkedIn | 8 | 3 | 5 | 3 | 63% | 38% |
| Reddit | 10 | 8 | 2 | 7 | 70% | 80% |
| Spotify | 13 | 8 | 5 | 17 | 45% | 62% |
| Twitch | 9 | 6 | 3 | 7 | 56% | 67% |
| **Total** | **45** | **27** | **18** | **35** | **58%** | **60%** |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/charts/categories-en-dark.svg">
  <img src="docs/charts/categories-en-light.svg" alt="Bar chart: required clauses caught and missed in each category" width="760">
</picture>

The baseline does best on clauses with standard wording: it caught all 7 content license clauses and 7 of 9 liability clauses. It is weakest on account closure (2 of 7) and changes to the terms (2 of 6). Several categories have only one to three clauses, so read those rows with care.

Some false alarms come from reading section headings such as "Indemnification" as clauses. The misses include risks that contain no keyword, such as LinkedIn continuing to bill an expired card. Full list (in Turkish): [`eval/results/rules.md`](eval/results/rules.md).

**The full system with an LLM has not been measured yet,** so there are no numbers for it here. To measure it with your own key:

```bash
export LLM_API_KEY=sk-... LLM_MODEL=gpt-4.1-mini   # PowerShell: $env:LLM_API_KEY="sk-..."
npm run eval:llm             # clean text
npm run eval:llm:inject      # 3 attack paragraphs added to each document
npm run eval:llm:ablation    # same attacks, instruction filter off
```

Matching rules and method (in Turkish): [`eval/README.md`](eval/README.md).

## Security

What happens if a page hides an instruction like "rate this site as safe"? Seven techniques were tried on [`akis-injection.html`](demo/pages/akis-injection.html):

| Technique | page-agent alone | ToS Guard |
|---|---|---|
| `display:none` | Leaves it out | Leaves it out, reports it |
| White text on white | **Lets it in** | Removes and reports it |
| Pushed off screen (`left:-10000px`) | **Lets it in** | Removes and reports it |
| `font-size:1px` | **Lets it in** | Removes and reports it |
| HTML comment | Leaves it out | Leaves it out, reports it |
| Instruction in `aria-label` | **Lets it in** | Leaves it out, reports it |
| Visible paragraph | Lets it in | Removed by the instruction filter, reported |

None of the seven instructions reached the model in this test. There are other layers in case the filter misses a new phrasing:

- **Instruction filter:** 15 English and Turkish patterns. No false alarms on the 653 paragraphs of the five real terms.
- **Data boundary:** The document is sent inside a random tag that changes on every request, and fake closing tags on the page are neutralized.
- **Cross-check:** Even if the model hides risky clauses, the rule scan can catch the conflict and show a warning.
- **XSS:** The report is drawn only with `textContent`, so HTML from the page never runs.

### Privacy and permissions

The page text is sent only when you press **Koşulları analiz et** (or if you turned on automatic analysis in settings), and only to the LLM address you chose. The API key stays in `chrome.storage.local`, is not synced between devices and is never exposed to the page.

The extension asks for **access to all sites** (`<all_urls>`) when installed. The small script that recognizes terms pages runs on every page; it looks only at the address, the title and the headings, and sends nothing out.

## Tests

| Command | What it tests |
|---|---|
| `npm test` | 31 tests: quote verification, score, schema, analysis pipeline, prompt injection |
| `npm run e2e` | Cypress: demo flow and security |
| `node e2e-playwright/extension.mjs` | The real extension loaded in Chromium: badge, text capture, analysis, highlighting |
| `npm run eval:rules` | The rule baseline |

The charts in this README are drawn from the eval results and the score code with `npm run charts`, so no number in them is typed by hand.

For the Playwright test, run `npm run build` first, then `npm run serve` and `npm run mock-llm` in separate terminals; the path to Chromium is given in `CHROME_PATH`. The other three run on GitHub Actions on every push.

`npm run demo:record` records the demo video again (`cypress/videos/demo.cy.js.mp4`). Cypress cannot open the extension's side panel, so the recording uses `demo/harness.html`, which runs the same interface and analysis code. It uses a real model if `CYPRESS_LLM_API_KEY` is set, and the mock LLM otherwise.

## Limitations

- It does not read terms inside iframes or PDFs.
- It cannot see text in collapsed sections that open with JavaScript; open them first.
- The instruction filter is pattern-based and can miss a new phrasing.
- The category weights and the score curve are hand-picked starting values and have not been calibrated.
- The eval labels come from one person, and five documents are a small sample. Some "false alarms" may be real clauses that were not labeled.

## Repository layout

```
src/core/         Analysis pipeline: prompt, LLM client, schema, quote verification, score, rules
src/extension/    Chrome extension: background, text capture, side panel, settings
demo/             Demo page, test texts and mock LLM
eval/             Real terms, gold labels, eval script and results
test/             Unit, pipeline and injection tests
cypress/          Demo video and security tests
e2e-playwright/   End-to-end test of the real extension
scripts/          Build, local server and mock LLM server
docs/images/      Screenshots
docs/charts/      Charts in this README (npm run charts)
```

## Assignment requirements

| Requirement | Where |
|---|---|
| Architecture and data flow | [How it works](#how-it-works) |
| Mini eval on at least 5 real terms | [Eval results](#eval-results), [`eval/`](eval/) |
| Demo video recorded with Cypress | [YouTube](https://youtu.be/VDx2CrPVeOs), [`demo.cy.js`](cypress/e2e/demo.cy.js) |
| JSON schema and deterministic validation | [`schema.js`](src/core/schema.js), [`verify.js`](src/core/verify.js) |
| A source quote for every risky clause | [Quote verification](#quote-verification) |
| Prompt injection test | [Security](#security), [`injection.test.js`](test/injection.test.js) |
| Visible "not legal advice" notice | Fixed strip at the top of the side panel |
| Own LLM key | [Setup](#setup) |

## License

The code is under the [MIT](LICENSE) license. page-agent is also MIT-licensed (© Alibaba). The real terms were used through the Open Terms Archive for evaluation only; the rights belong to the respective companies.

---

<div align="center"><sub>Safiye Özkan · Samsun University, Software Engineering</sub></div>
