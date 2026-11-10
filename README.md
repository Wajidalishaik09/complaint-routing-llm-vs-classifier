# Complaint Routing: LLM vs. Classical Classifier

**How many labelled examples does a cheap text classifier need before it matches an
untrained large language model at routing bank complaints — and at what cost?**

MAIB research project · S P Jain School of Global Management, Dubai
Shaik Wajid Ali (AM25DXB013) · Supervisor: Dr. Debashis Guha

> **Status: in progress (updated 10 Nov 2026).** The work for weeks 1–3 is
> complete: both methods are scored on the same sealed test set
> ([week 3 table](results/week3_table.md)). Costs, timings and the decision chart
> (week 4) are not done yet, so there is no break-even figure or decision rule yet.

---

## The question

A bank receives thousands of written complaints a day, each of which must reach the
right product team. Two ways to automate that routing fail in opposite directions:

| | Method A — trained classifier | Method B — LLM, untrained |
|---|---|---|
| Running cost | effectively zero | paid per complaint, forever |
| Setup cost | staff hours spent labelling | none |
| Works on a brand-new product? | no — no labels exist | yes, immediately |

So the useful question is not *which is better* but **where they cross**: how many
labelled examples Method A needs before it matches Method B. That number converts a
technical comparison into a decision an operations manager can act on.

## Data

[CFPB Consumer Complaint Database narratives archive](https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/)
— the six monthly exports covering **March to August 2026**, the range the brief
names. The archive now publishes one file per month, so "March to August" is six
files (see [`notes/decisions.md`](notes/decisions.md)). The CFPB stopped publishing
complaint narratives on 14 August 2026.

| Stage | Rows |
|---|---|
| Raw across 6 exports | 3,813,148 |
| With a narrative, received after Aug 2023 | 87,043 |
| After de-duplicating Complaint ID | 87,043 |

Filters follow the brief exactly: keep complaints with a narrative, received after
August 2023, product as the label, `XXXX` masks left in place. No other filter is
applied.

11 product categories. Imbalanced: the largest (debt collection) is 32.7% of
complaints, the smallest (debt or credit management) 0.90%. Full table:
[`results/category_counts.csv`](results/category_counts.csv).

### Data-quality findings

Four issues found by inspection, each of which would have corrupted results silently
rather than raising an error:

1. **Inconsistent date formats.** The August 2026 export uses `DD/MM/YYYY`; the
   others use ISO dates. Parsing the column with a single assumed format converts
   the mismatched month to nulls without warning. Handled by sniffing the format
   per file.
2. **Duplicate extracts.** An unzip run twice produced a second copy of every CSV.
   Loading both would have placed the same complaint in the training pool and the
   sealed test set — leakage that inflates every accuracy figure invisibly.
   Removed, with a `Complaint ID` de-duplication as a second line of defence.
3. **Narrative publication wound down before the cut-off.** Complaints with a
   usable narrative fall from 21,640 in the March 2026 export to 10,002 in July
   and a single one in August ([`results/filter_log.txt`](results/filter_log.txt)).
4. **Category mix depends on the window chosen.** On Mar–Aug 2026, credit
   reporting is 4.1% of complaints; across the wider Jul 2025 – Aug 2026 window
   used in a superseded first run it was 61.9%. Two researchers using different
   windows would reach different conclusions.

## Experimental design

The test set was drawn, checksummed and committed **before any model was scored on
it**, so no result can have been tuned against it.

| Set | Size | Purpose |
|---|---|---|
| test | 2,000 | sealed; every method is scored on exactly these |
| dev | 200 | LLM prompt design only |
| train pool | 84,843 | all Method A training draws |

Test and dev are **drawn at random** (seed 42), as the brief specifies, with zero
`Complaint ID` overlap between the three sets (verified). SHA-256 fingerprints are
in [`notes/checksums.txt`](notes/checksums.txt), committed in `3193c66`.

**Correction history.** A first run on 3 Nov used a ten-export window and a test
set stratified on product. Both deviated from the brief and were corrected on
5 Nov; those outputs are kept, clearly marked, in
[`archive_v1_stratified/`](archive_v1_stratified/) and must not be cited as results.

## Method A — TF-IDF + logistic regression

`TfidfVectorizer(min_df=2, ngram_range=(1,2), sublinear_tf=True, max_features=200_000)`
into `LogisticRegression(max_iter=1000, class_weight="balanced")`. Trained at five
sizes drawn from the pool, three repeats at the smaller sizes, scored on the sealed
test set.

| Training examples | Accuracy | Macro-F1 (mean) | Macro-F1 range |
|---|---|---|---|
| 100 (3 draws) | 0.5757 | 0.3745 | 0.3529 – 0.4015 |
| 500 (3 draws) | 0.7032 | 0.5227 | 0.5204 – 0.5255 |
| 2,000 (3 draws) | 0.7618 | 0.6256 | 0.5983 – 0.6682 |
| 10,000 | 0.8085 | 0.7405 | — |
| 50,000 | 0.8370 | 0.7809 | — |

Source: [`results/learning_curve.csv`](results/learning_curve.csv).

**Majority-class baseline accuracy: 0.318** — a model that reads nothing and always
predicts "Debt collection". Prediction cost: about 0.12 seconds per 1,000
complaints at n=50,000 (Apple M4, CPU only).

### What the numbers show

**The curve has not plateaued.** Macro-F1 is still rising between 10,000 and
50,000 examples (+0.040). If Method B scores above about 0.78 macro-F1, the crossing
point lies beyond the measured range; the pool (84,843) allows one more size.

**Small categories pull macro-F1 down.** At n=50,000, macro-F1 over all 11
categories is 0.781; over the 9 categories with at least 30 test complaints it is
0.826. Prepaid card (26 test complaints, F1 0.49) and debt or credit management
(17, F1 0.67) are measured on few examples, so per-category F1 is reported with its
test count ([`results/method_a_per_category.csv`](results/method_a_per_category.csv)).

**Most errors sit between related products.** Of 326 errors at n=50,000, checking
or savings ↔ money transfer accounts for 62 and debt collection ↔ credit reporting
for 31. Some of these complaints genuinely involve two products; this is examined
in the week 5 error analysis.

## Method B — LLM with no training

Google Gemini API, two models from one provider: **`gemini-3.5-flash-lite`**
(low-cost, thinking `minimal`) and **`gemini-3.8-flash`** (higher-priced, thinking
`low`), temperature 0. The prompt lists the 11 category names exactly as in the
data, each with a one-line description, and asks for one category name only.
Answers must match a name exactly; anything else is counted as invalid, never
corrected. Every response is saved as it arrives with its token counts.

The prompt was designed on the **200-complaint dev set only**:

| Prompt | Flash-Lite accuracy / macro-F1 | Flash accuracy / macro-F1 |
|---|---|---|
| v1 | 0.760 / 0.625 | 0.770 / 0.640 |
| v2 (adds a debt-collection routing rule) | 0.835 / 0.670 | 0.845 / 0.682 |

v2 was adopted by a rule written down before it was run (macro-F1 +0.02 on both
models, no accuracy drop) and frozen in `e5f2d53`. These are **dev-set** scores, not
results. Full history: [`notes/prompts.md`](notes/prompts.md); model choice and
prices: [`notes/decisions.md`](notes/decisions.md),
[`notes/assumptions.md`](notes/assumptions.md),
[`notes/evidence/pricing_2026-11-10.md`](notes/evidence/pricing_2026-11-10.md).

## Week 3 — both methods on the same test set

The frozen v2 prompt was run **once** on the 2,000 test complaints on 10 Nov 2026,
after the freeze commit; nothing was changed after seeing the results. Raw
responses: `results/method_b/test_*_v2.jsonl`.

| Method | Labelled examples | Accuracy | Macro-F1 | Invalid answers |
|---|---|---|---|---|
| Majority baseline | 0 | 0.318 | — | — |
| Method A | 100 (mean of 3) | 0.576 | 0.375 | — |
| Method A | 500 (mean of 3) | 0.703 | 0.523 | — |
| Method A | 2,000 (mean of 3) | 0.762 | 0.626 | — |
| Method A | 10,000 | 0.809 | 0.741 | — |
| **Method B: gemini-3.5-flash-lite** | **0** | **0.828** | **0.753** | 0 |
| **Method B: gemini-3.8-flash** | **0** | **0.843** | **0.766** | 0 |
| Method A | 50,000 | 0.837 | 0.781 | — |

Source: [`results/week3_table.md`](results/week3_table.md) (4 decimals), built by
`src/06_week3_table.py` from saved outputs only.

**What it shows so far.** On macro-F1 both LLMs fall between Method A at 10,000
and at 50,000 labelled examples; no size between those two was measured, so the
break-even is not yet pinned to a single number. On accuracy, gemini-3.8-flash is
above Method A at 50,000, while on macro-F1 it is below — the choice of headline
measure matters. The two LLMs agree on 90.6% of test complaints; their largest
confusions are the same product pairs Method A confuses (debt collection → credit
reporting, checking ↔ money transfer), which the week 5 error analysis examines.

## Repository layout

```
src/01_describe.py     category count table
src/02_filter.py       load the six exports, filter, de-duplicate
src/03_split.py        create and seal test/dev/pool  (refuses to run twice)
src/03b_examples.py    example complaint per category (training pool only)
src/04_method_a.py     Method A learning curve
src/05_method_b.py     Method B LLM runner (Gemini API); refuses the test set
                       without --approve-test-run and a committed prompt
src/06_week3_table.py  week 3 table: both methods' test scores
prompts/               v1.txt, v2.txt (v2 frozen for the test run)
notes/                 logbook, decisions, assumptions, prompts, sources, checksums
results/               every figure quoted above; results/method_b/ holds raw
                       LLM responses (one JSON line per complaint)
archive_v1_stratified/ superseded 3 Nov outputs, kept for the audit trail
data/splits/           test_set.parquet, dev_set.parquet  (train pool not tracked)
```

Raw exports (about 1.2 GB) and the training pool (63 MB) are not tracked.
`src/02_filter.py` and `src/03_split.py` regenerate them from the public archive.

## Reproducing

```bash
# download the six Mar–Aug 2026 monthly exports into data/raw/, then:
python src/02_filter.py
python src/01_describe.py
python src/03_split.py      # will refuse if splits already exist
python src/04_method_a.py

# Method B needs a Gemini API key in the environment variable GEMINI_API_KEY
python src/05_method_b.py --model gemini-3.5-flash-lite --prompt prompts/v2.txt --split dev --thinking minimal
python src/05_method_b.py --model gemini-3.8-flash      --prompt prompts/v2.txt --split dev --thinking low
```

Package versions: [`requirements.txt`](requirements.txt) (pinned) and
`notes/environment.txt`.

## Remaining work

- Week 4 — token costs at published prices on the run day, labelling cost measured
  by timing 50 complaints, confusion matrix per method, decision chart
- Week 5 — hand-audit 150–200 model/label disagreements
- Week 6 — report, one-page memo with the decision rule, reproducible code

## Sources

- [CFPB Consumer Complaint Database Narratives Archive](https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/)
- [CFPB Consumer Complaint Database field reference](https://cfpb.github.io/api/ccdb/fields.html)
- [Gemini API pricing](https://aistudio.google.com/docs/pricing) (read 10 Nov 2026)

## Running in Docker

The environment is pinned so the results can be reproduced without matching the
authoring machine's Python installation.

```bash
docker compose run --rm pipeline                           # verify the environment
docker compose run --rm pipeline python src/02_filter.py   # run a stage
```

`data/`, `results/` and `notes/` are bind-mounted, so outputs land on the host
exactly as if the scripts had run natively. The raw CFPB exports are not included
and must be downloaded into `data/raw/` first; `src/02_filter.py` and
`src/03_split.py` rebuild everything downstream of them.

**On numerical reproducibility.** The experimental design reproduces exactly: the
sealed test set is byte-identical (verify against `notes/checksums.txt`) and all
sampling uses a fixed seed. The arithmetic does not reproduce bit-identically
across processor architectures — results here were produced on arm64 (Apple M4),
and BLAS implementations differ on amd64, so figures may vary in roughly the
fourth decimal place. LLM answers come from a hosted model, so a re-run may not
return identical answers even at temperature 0; the original responses are kept in
`results/method_b/`.
