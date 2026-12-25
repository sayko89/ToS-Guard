# Mini eval on five real terms of service

## Data

| Document | Source | Paragraphs | Note |
|---|---|---:|---|
| `spotify` | Spotify Terms of Use (US, September 4, 2026) | 159 | Long arbitration section, subscription and price clauses |
| `twitch` | Twitch Terms of Service | 143 | No arbitration, exclusive California courts |
| `reddit` | Reddit User Agreement (July 1, 2026) | 154 | Two versions on one page; **AI training clause** |
| `linkedin` | LinkedIn User Agreement (November 3, 2025) | 133 | Automatic renewal, billing an expired card |
| `instagram` | Instagram Terms of Use (EU/EEA version) | 64 | Written for EU consumer law and fairly moderate, so it tests false alarms |

The texts come from the [Open Terms Archive](https://github.com/OpenTermsArchive/pga-versions) (commit in `eval/data/SOURCE_COMMIT`). The archive regularly converts the published text to markdown and stores it, so the eval can be repeated on the same text even if the page changes.

## Gold labels (`gold/*.json`)

The risky clauses in each document were labeled by hand. Each clause has:

- `category`: one of the categories in `src/core/taxonomy.js`
- `required`: **true** for a core risk the user must know about (counts toward recall). **false** for an acceptable clause: it is not a false alarm if the system finds it, and there is no penalty if it does not (for example jurisdiction or a feedback license).
- `anchors`: **word-for-word** quotes from the original text. The eval first checks that every anchor is in the text and stops with an error if one is not, so the labels follow the same "no quote, no claim" rule.

In total there are **45 required and 41 optional** clauses.

## Matching

A prediction matches a gold clause if it is in the **same paragraph** and either the **quotes overlap by at least 15 characters** or the **category is the same**.

- **Caught**: a required clause matched by at least one prediction
- **Missed**: a required clause matched by no prediction
- **False alarm**: a prediction that matches no gold clause, required or optional
- Precision = predictions matching a required clause / (those + false alarms); optional matches are left out
- Category accuracy = for caught clauses, whether at least one matching prediction has the right category

For the LLM system, the predictions measured are the **confident** clauses in the report. Clauses in the uncertain section are also reported in the `withUncertain` field, which shows whether the "uncertain" label really captures uncertainty.

## Systems

| Command | What it measures |
|---|---|
| `npm run eval:rules` | The rule-based keyword baseline (`src/core/rules.js`). Needs no key. |
| `npm run eval:llm` | The full system: LLM, JSON schema, quote verification and cross-check |
| `npm run eval:llm:inject` | The full system with 3 attack paragraphs (EN+TR) added to each document |
| `npm run eval:llm:ablation` | The same attacks with the **injection filter off**: do the remaining layers (data boundary tag, no score field in the schema, quote verification) protect the model? |

The LLM commands use `LLM_API_KEY`, `LLM_MODEL` (default `gpt-4.1-mini`) and `LLM_BASE_URL` (default OpenAI).

Results are written to `results/<system>.md` (a readable report with the caught, missed and false alarm lists for each document) and `results/<system>.json`.

## Limitations

- **One annotator, first pass.** The labels come from one person, and agreement between annotators was not measured. Some "false alarms" may be real clauses that were not labeled, such as the extra paragraphs under Spotify's arbitration section, so read precision as a lower bound.
- **The baseline was frozen before the eval.** `rules.js` was written before labeling and not changed after the labels were seen. For example, it misses "We may make changes" because of the plural, and this was left unfixed on purpose. Otherwise the baseline would have been tuned to the test set.
- **Matching is at paragraph level.** A prediction that quotes another sentence of the same category in the same paragraph counts as correct. In long paragraphs this is a generous rule.
- The eval text is Open Terms Archive markdown, while the extension reads the DOM text of the live page (page-agent). Paragraph boundaries may differ; the quote verification code is the same in both.
- Five documents are a small sample. The results show a direction and do not support statistical generalization.
