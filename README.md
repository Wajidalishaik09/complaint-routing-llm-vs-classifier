# Complaint Routing: LLM vs. Classical Classifier

**How many labelled examples does a cheap text classifier need before it matches an
untrained large language model at routing bank complaints — and at what cost?**

MAIB research project · S P Jain School of Global Management, Dubai
Shaik Wajid Ali (AM25DXB013) · Supervisor: Dr. Debashis Guha

> **Status: complete (updated 30 Nov 2026).** The data window was widened to
> Sep 2023 – Aug 2026 at Dr. Guha's request (14 Nov). Both methods have been
> run and scored on a sealed test set, with accuracy, macro-F1, LLM cost,
> time and a confusion matrix for every method
> ([results table](results/results_table.md)), Method A's labelling cost and the
> four break-evens ([break-even](results/break_even.md)) and the
> [decision chart](results/decision_chart.png). The blind error-analysis audit
> ([error analysis](results/error_analysis.md)), one-page decision memo
> ([memo](report/memo.md)) and presentation deck (`slides/`) are complete.
> The completed six-month version is kept as a baseline
> (local git tag `six-month-baseline`, files in [`archive_6month/`](archive_6month/)).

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
— the 17 exports covering **September 2023 to August 2026**. The brief keeps only
complaints received after August 2023, because the CFPB changed its product
categories then; this is the longest window that rule allows. Dr. Guha asked for a
much longer window than six months, and Sep 2023 – Aug 2026 (about three years) is
the most the brief permits (see [`notes/decisions.md`](notes/decisions.md)). The CFPB
stopped publishing complaint narratives on 14 August 2026.

| Stage | Rows |
|---|---|
| Raw across 17 exports | 13,495,502 |
| With a narrative, received after Aug 2023 | 2,323,440 |
| After de-duplicating Complaint ID | 2,323,440 (0 duplicates) |

Received dates run from 1 Sep 2023 to 11 Aug 2026. Filters follow the brief
exactly: keep complaints with a narrative, received after August 2023, product as
the label, `XXXX` masks left in place. No other filter is applied
([`results/filter_log.txt`](results/filter_log.txt)).

11 product categories, heavily imbalanced: credit reporting is 71.7% of
complaints, the smallest (debt or credit management) 0.24%. Full table:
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
   and a single one in August.
4. **Category mix depends on the window chosen.** Credit reporting is 4.1% of
   complaints on Mar–Aug 2026 but 71.7% on Sep 2023 – Aug 2026. Two researchers
   using different windows would reach different conclusions.

## Experimental design

The test set was drawn, checksummed and committed **before any model was scored on
it**, so no result can have been tuned against it.

| Set | Size | Purpose |
|---|---|---|
| test | 2,000 | sealed; every method is scored on exactly these |
| dev | 200 | LLM prompt design only |
| train pool | 2,321,240 | all Method A training draws |

Test and dev are **drawn at random** (seed 42), as the brief specifies, with zero
`Complaint ID` overlap between the three sets (verified). The 200 six-month dev
complaints and the 11 example complaints read during data description were
excluded from the new test and dev sets (placed in the pool), so nothing seen
during development is scored. SHA-256 fingerprints are in
[`notes/checksums.txt`](notes/checksums.txt), committed in `e2397eb`.

Because the draw is random, small categories are thin in the test set: debt or
credit management has 7 test complaints, prepaid card 11, payday loan 18.

**Correction history.** A first run on 3 Nov used a ten-export window and a test
set stratified on product ([`archive_v1_stratified/`](archive_v1_stratified/)).
The six-month Mar–Aug 2026 version (5–13 Nov) is in
[`archive_6month/`](archive_6month/). Neither is cited as a result.
(Update 17 Nov: the six-month version is now reported as a parallel analysis —
see "Two data windows, side by side" below. The 3 Nov stratified run is still
not cited.)

## Method A — TF-IDF + logistic regression

`TfidfVectorizer(min_df=2, ngram_range=(1,2), sublinear_tf=True, max_features=200_000)`
into `LogisticRegression(max_iter=1000, class_weight="balanced")`. Trained at the
brief's five sizes plus 20,000, 30,000 and 100,000, drawn from the pool, three
repeats at the three smallest sizes, scored on the sealed test set.

| Training examples | Accuracy | Macro-F1 (mean) | Macro-F1 range |
|---|---|---|---|
| 100 (3 draws) | 0.7543 | 0.2099 | 0.1870 – 0.2475 |
| 500 (3 draws) | 0.8180 | 0.3719 | 0.3526 – 0.4043 |
| 2,000 (3 draws) | 0.8370 | 0.5011 | 0.4438 – 0.5366 |
| 10,000 | 0.8650 | 0.6577 | — |
| 20,000 | 0.8635 | 0.6610 | — |
| 30,000 | 0.8665 | 0.6899 | — |
| 50,000 | 0.8690 | 0.6913 | — |
| 100,000 | 0.8685 | 0.6976 | — |

Source: [`results/learning_curve.csv`](results/learning_curve.csv).

**Majority-class baseline accuracy: 0.7185** — a model that reads nothing and
always predicts "Credit reporting". This is why accuracy is a weak measure here and
macro-F1 is the primary one.

**Small categories pull macro-F1 down.** At n=100,000, macro-F1 over the 6
categories with at least 30 test complaints is 0.797; debt or credit management
(7 test complaints) scores F1 0.222. Per-category scores are reported with their
test counts ([`results/method_a_per_category.csv`](results/method_a_per_category.csv)).

## Method B — LLM with no training

Google Gemini API, two models from one provider: **`gemini-3.5-flash-lite`**
(inexpensive, thinking `minimal`) and **`gemini-3.8-flash`** (more capable,
thinking `low`), temperature 0. The prompt lists the 11 category names exactly as
in the data, each with a one-line description, and asks for one category name
only. Answers must match a name exactly; anything else is counted as invalid,
never corrected. Every response is saved as it arrives with its token counts.

The prompt was redesigned on the **new 200-complaint dev set only**, with a
decision rule written down before any run (adopt a revision only if dev macro-F1
rises by ≥0.02 on both models with no accuracy drop; at most one revision):

| Prompt | Flash-Lite accuracy / macro-F1 | Flash accuracy / macro-F1 |
|---|---|---|
| v2 (unchanged from the six-month study) | 0.845 / 0.732 | 0.930 / 0.824 |
| v3 (rewritten credit-reporting rule) | 0.900 / 0.753 | 0.900 / 0.759 |

v3 failed the rule on Flash, so **v2 was kept** (frozen in `e5f2d53`). These are
**dev-set** scores, not results. Full history: [`notes/prompts.md`](notes/prompts.md).

## Results — every method on the same test set

The frozen v2 prompt was run **once** on the 2,000 test complaints on 16–17 Nov
2026; nothing was changed after seeing the results. (The Flash run paused at 1,961
answers when the API account reached its monthly spending cap; after the cap was
raised, the same command sent only the 39 missing complaints — see
[`notes/logbook.md`](notes/logbook.md).) Raw responses:
`results/method_b/test_*_v2.jsonl`.

| Method | Labelled examples | Accuracy | Macro-F1 | Invalid | Cost per 1,000 | Seconds per 1,000 |
|---|---|---|---|---|---|---|
| Majority baseline | 0 | 0.719 | — | — | — | — |
| Method A | 100 (mean of 3) | 0.754 | 0.210 | — | ≈ $0 + $30.7 labelling | 0.06 |
| Method A | 2,000 (mean of 3) | 0.837 | 0.501 | — | ≈ $0 + $614 labelling | 0.08 |
| Method A | 10,000 | 0.865 | 0.658 | — | ≈ $0 + $3,070 labelling | 0.08 |
| Method A | 20,000 | 0.864 | 0.661 | — | ≈ $0 + $6,140 labelling | 0.09 |
| **Method B: gemini-3.5-flash-lite** | **0** | **0.760** | **0.668** | 1 | **$0.23** | **857** |
| Method A | 30,000 | 0.867 | 0.690 | — | ≈ $0 + $9,200 labelling | 0.10 |
| Method A | 100,000 | 0.869 | 0.698 | — | ≈ $0 + $30,700 labelling | 0.09 |
| **Method B: gemini-3.8-flash** | **0** | **0.832** | **0.742** | 0 | **$0.91** | **2,858** |

LLM cost = recorded tokens × Google's published prices on 16 Nov 2026
([`notes/evidence/pricing_2026-11-16.md`](notes/evidence/pricing_2026-11-16.md)).
Method A's cost is one-off labelling: labels × 46.0 s × $24.01/hour ÷ 3,600, about
$307 per 1,000 labels (see below). LLM time is the mean API call time with one
call at a time. Full table with every size, and the five largest confusions per
method: [`results/results_table.md`](results/results_table.md), built by
`src/06_results_table.py` from saved outputs only. Confusion matrices:
[`results/confusion_matrices.png`](results/confusion_matrices.png) and the CSVs in
`results/`.

**What it shows so far.**
- On **macro-F1**, Flash-Lite (0.668) falls between Method A at 20,000 (0.661) and
  30,000 (0.690) labelled examples. Flash (0.742) is above Method A at every size
  measured, including 100,000 (0.698), so its crossing point, if there is one, lies
  beyond the measured range.
- On **accuracy**, Method A passes Flash-Lite by 500 examples and Flash by 2,000.
  The choice of headline measure changes the answer.
- The largest error for every method is credit reporting → debt collection (75
  for Method A at 100,000; 250 for Flash-Lite; 161 for Flash). The two products
  overlap in this data, which the error analysis will examine.

### Decision chart

![Decision chart: Method A's macro-F1 against labelled examples, with both LLMs as horizontal lines](results/decision_chart.png)

The brief's main result: Method A's test macro-F1 against the number of labelled
examples (log scale), the two LLMs as horizontal lines, and the top axis giving the
one-off labelling cost of each size. Method A reaches Flash-Lite between 20,000 and
30,000 labels (shaded; the hollow circle is the interpolated estimate). Its point
estimate stays below Flash at every size measured; the dashed orange arrow is the
0.044 gap at 100,000 labels, labelled with its 95% bootstrap interval.

**Companion chart: the same layout with accuracy on the y-axis.**

![Companion chart: Method A's accuracy against labelled examples, with both LLMs as horizontal lines](results/accuracy_chart.png)

On accuracy the result is the opposite: Method A overtakes Flash-Lite just above 100
labels (inside the draw-to-draw spread at 100, so no point estimate) and Flash around
2,000 labels, not by 2,000 (one of the three draws at 2,000 fell short). The
macro-F1 chart alone reads as "the LLM wins"; side by side, they show why the
decision rule below favours the classifier. Both are built by `src/09_decision_chart.py` from
`results/break_even.csv` and saved as `.png` and `.svg`.

### Labelling cost and break-even

> **Headline.** To match even the cheap LLM on macro-F1, where the rare categories
> count as much as the common ones, Method A needs 20,000–30,000 labels. Labelling
> 30,000 complaints costs about **$9,200**: the same money would route about
> **40 million complaints** through Flash-Lite. Against the capable LLM (Flash),
> Method A's point estimate stays below at every training size measured.

**Bootstrap caveat** ([`results/bootstrap.md`](results/bootstrap.md), 10,000 paired resamples of the test set): on macro-F1 Flash is ahead in 97.1% of resamples, but the 95% interval marginally includes zero, so the difference is suggestive rather than established (gap 0.044, 95% CI −0.001 to +0.094); Method A's accuracy lead over both LLMs held in every resample.

**Labelling cost.** I timed myself labelling 50 complaints drawn at random from the
training pool: **46.0 s** per complaint on average (median 25.9 s), reading at a
median 192 words a minute, agreeing with the consumer's label on 42 of 50. The wage
is the U.S. BLS hourly mean for banks and credit unions, May 2025 (NAICS 5220A1):
**$24.01** for Customer Service Representatives (main) and **$46.79** for Compliance
Officers (high case); wages only, without benefits
([`notes/evidence/bls_wages_2026-11-17.md`](notes/evidence/bls_wages_2026-11-17.md)).
Cost = seconds × wage ÷ 3,600: about **$307 per 1,000 labels** (about $598 at the
high wage).

All cost figures carry the uncertainty of a 50-complaint timing sample, so they are
rounded to three significant figures. The band from the median time at the main
wage to the mean time at the high wage, **$173–$598 per 1,000 labels**, is a better
guide to the real range than any single point estimate.

**Four break-evens** ([`results/break_even.md`](results/break_even.md), built by
`src/08_break_even.py`). The measured bracket is the answer; the interpolated figure
is a log-linear estimate between the two bracketing sizes, not a measurement, and is
not quoted where the crossing sits inside the run-to-run noise.

| Comparison | Measured bracket | Read as | Interpolated | Labelling cost at the upper bracket ($24.01 / $46.79) | Same money routes through the LLM |
|---|---|---|---|---|---|
| Accuracy vs Flash-Lite (0.760) | 100 – 500 labels | just above 100 | not quoted (inside noise) | about $153 / $299 | about 673,000 / 1,310,000 complaints |
| Accuracy vs Flash (0.832) | 500 – 2,000 labels | **around 2,000, not "by 2,000"** | about 1,340 | about $614 / $1,200 | about 674,000 / 1,310,000 complaints |
| Macro-F1 vs Flash-Lite (0.668) | 20,000 – 30,000 labels | 20,000 – 30,000 | about 22,100 | about $9,200 / $17,900 | about 40,400,000 / 78,700,000 complaints |
| Macro-F1 vs Flash (0.742) | **no crossing up to 100,000** | not matched (point estimate; gap suggestive, not established) | — | — | — |

- **Accuracy vs Flash is marginal at 2,000.** The mean of the three draws at 2,000
  labels (0.837) exceeds Flash (0.8315), but one of the three draws did not (0.8295).
  So the crossing should be read as "around 2,000" rather than "by 2,000": a bank
  labelling 2,000 complaints can expect to match Flash on accuracy, not be sure of it.
- **Accuracy vs Flash-Lite is just above 100.** Flash-Lite's 0.760 is 0.006 above
  Method A's mean at 100 labels, less than half the spread of the three draws there
  (0.7465–0.7590). All three are below and all three at 500 are above, so the bracket
  holds, but a point inside it (log-linear: about 115) cannot be pinned down.
- **Macro-F1 vs Flash is a finding, not a missing value.** Method A scores 0.691 at
  50,000 labels and 0.698 at 100,000: twice the labels for +0.006. The curve has
  flattened 0.044 below Flash, so more labels of the same kind are not closing the
  measured gap; the gap itself is suggestive rather than established (bootstrap above).
- **The accuracy break-evens say little about rare categories.** At 500 labels a
  random draw holds on average about 1 complaint from the rarest category (Debt or
  credit management, 0.24% of complaints); at 2,000, about 5. Accuracy is carried by
  the large categories. At the macro-F1 break-even with Flash-Lite (20,000–30,000)
  the rarest category has about 48–72 examples (1,820–2,730 per category on
  average).
- Read in money: labelling 2,000 complaints costs about $614, the same as routing
  about 674,000 complaints through Flash. Labelling 30,000 costs about $9,200, the
  same as routing about 40 million complaints through Flash-Lite.
- The two accuracy crossings land on almost the same volume (about 673,000 and
  674,000) by coincidence: Flash costs about four times Flash-Lite per complaint and
  its bracket ends at four times the labels (2,000 vs 500), so the two cancel. It is
  not a finding.

**Decision rule (draft for the memo, revised 18 Nov 2026 after the bootstrap).**
Label about 2,000 complaints and use the classifier. It routes more complaints correctly than either LLM — a lead that held in every one of 10,000 resamples — and costs essentially nothing to run. On rare categories the evidence does not separate the two methods, so if rare-category accuracy is critical, run both on your own complaints before committing.
Labelling 2,000 complaints costs about $614, equivalent to routing about 674,000
complaints through Flash.

## Two data windows, side by side

The project is reported on two windows in parallel: the **three-year** window
above (the main analysis, at Dr. Guha's request) and the **six-month** window
Mar–Aug 2026 (the range the brief names as its example, completed 5–10 Nov 2026).
Each window has its own sealed test set, its own Method A learning curve and its
own single LLM test run with the same frozen prompt v2, so each column below is a
complete, fair comparison on its own.

| | Six months (Mar–Aug 2026) | Three years (Sep 2023 – Aug 2026) |
|---|---|---|
| Exports | 6 | 17 |
| Complaints after filtering | 87,043 | 2,323,440 |
| Largest category | Debt collection 32.7% | Credit reporting 71.7% |
| Test set (2,000, random, seed 42) | sha256 `d3181cb6…` | sha256 `0f5fe312…` |
| Majority baseline accuracy | 0.3180 | 0.7185 |
| Method A at 10,000 (accuracy / macro-F1) | 0.8085 / 0.7405 | 0.8650 / 0.6577 |
| Method A at 50,000 | 0.8370 / 0.7809 | 0.8690 / 0.6913 |
| Method A at 100,000 | not run | 0.8685 / 0.6976 |
| gemini-3.5-flash-lite | 0.8275 / 0.7532 | 0.7600 / 0.6682 |
| gemini-3.8-flash | 0.8425 / 0.7659 | 0.8315 / 0.7417 |
| Invalid LLM answers | 0 / 0 | 1 / 0 |
| LLM cost per 1,000 (Lite / Flash) | $0.24 / $0.93 (10 Nov prices) | $0.23 / $0.91 (16 Nov prices) |
| Break-even on macro-F1 | both LLMs between 10,000 and 50,000 | Lite between 20,000 and 30,000; Flash beyond 100,000 |
| Largest LLM test error | Lite: Checking → Money transfer (45); Flash: Debt collection → Credit reporting (47) | Both: Credit reporting → Debt collection (Lite 250, Flash 161) |

**Rule for reading it:** compare methods only within a column. Rows from
different columns come from different test sets and category mixes, so a
Method A score from one window must not be set against an LLM score from the
other. What the two columns show together is that **the answer depends on the
data window**: the category mix changes, and with it the baseline, the main
error and the break-even.

Six-month sources: git tag `six-month-baseline` (results/week3_table.md,
learning curve, per-category scores), [`archive_6month/`](archive_6month/)
(test and dev sets, checksums, raw LLM responses), and the backup files
`data/interim/filtered_6month_MarAug2026.parquet` and
`data/splits/train_pool_6month_MarAug2026.parquet` (not tracked, like all data
files). Nothing from the six-month analysis has been deleted.

## Repository layout

```
src/01_describe.py       category count table
src/02_filter.py         load the 17 exports, filter, de-duplicate
src/03_split.py          create and seal test/dev/pool (run once per data window)
src/03b_examples.py      example complaint per category
src/04_method_a.py       Method A learning curve
src/05_method_b.py       Method B LLM runner (Gemini API); refuses the test set
                         without --approve-test-run and a committed prompt
src/06_results_table.py  four measures + confusion matrix for every method
src/07_labelling_page.py builds the 50-complaint labelling timer page
src/08_break_even.py     four break-evens, labelling cost, equivalent LLM volume
src/09_decision_chart.py decision chart (macro-F1) and companion accuracy chart
prompts/                 v1.txt, v2.txt (frozen for the test run), v3.txt (rejected)
notes/                   logbook, decisions, assumptions, prompts, sources, checksums
results/                 every figure quoted above; results/method_b/ holds raw
                         LLM responses (one JSON line per complaint)
archive_6month/          the completed Mar–Aug 2026 version (baseline)
archive_v1_stratified/   superseded 3 Nov outputs, kept for the audit trail
data/splits/             test_set.parquet, dev_set.parquet (train pool not tracked)
```

Raw exports (about 6.1 GB) and the training pool (1.1 GB) are not tracked.
`src/02_filter.py` and `src/03_split.py` regenerate them from the public archive.

## Reproducing

```bash
# download the 17 exports (Sep 2023 - Aug 2026) into data/raw/, then:
python src/02_filter.py
python src/01_describe.py
python src/03b_examples.py
python src/03_split.py
python src/04_method_a.py

# Method B needs a Gemini API key in the environment variable GEMINI_API_KEY
python src/05_method_b.py --model gemini-3.5-flash-lite --prompt prompts/v2.txt --split dev --thinking minimal
python src/05_method_b.py --model gemini-3.8-flash      --prompt prompts/v2.txt --split dev --thinking low
python src/06_results_table.py
python src/08_break_even.py
python src/09_decision_chart.py
```

Package versions: [`requirements.txt`](requirements.txt) (pinned) and
`notes/environment.txt`.

## Remaining work

- Error analysis: hand-audit 150–200 model/label disagreements
- Report and one-page memo with the decision rule

## Sources

- [CFPB Consumer Complaint Database Narratives Archive](https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/)
- [CFPB Consumer Complaint Database field reference](https://cfpb.github.io/api/ccdb/fields.html)
- [Gemini API pricing](https://aistudio.google.com/docs/pricing) (read 16 Nov 2026)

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
