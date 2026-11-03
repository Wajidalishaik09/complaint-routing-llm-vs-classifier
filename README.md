# Complaint Routing: LLM vs. Classical Classifier

**How many labelled examples does a cheap text classifier need before it matches an
untrained large language model at routing bank complaints — and at what cost?**

MAIB research project · S P Jain School of Global Management, Dubai
Shaik Wajid Ali (AM25DXB013) · Supervisor: Dr. Debashis Guha

> **Status: in progress.** Weeks 1–2 of 6 complete. Method A (classical
> classifier) is measured; Method B (LLM) is not yet run, so the headline
> break-even figure does not exist yet. Nothing below is a final result.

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
— ten monthly exports, July 2025 to August 2026. The CFPB stopped publishing
complaint narratives on 14 August 2026; the archive is closed.

| Stage | Rows |
|---|---|
| Raw across 10 exports | 7,853,060 |
| With a usable narrative, received after Aug 2023 | 648,257 |
| After de-duplicating Complaint ID | 648,257 |

11 product categories. Heavily imbalanced: the largest (credit reporting) is 61.9%
of complaints, the smallest (debt or credit management) 0.36%.

### Data-quality findings

Four issues found by inspection, each of which would have corrupted results silently
rather than raising an error:

1. **Inconsistent date formats.** Nine exports use ISO dates; the August 2026 export
   uses `DD/MM/YYYY`. Parsing the column with a single assumed format converts the
   mismatched month to nulls without warning, which would have dropped that month
   entirely. Handled by sniffing the format per file.
2. **Duplicate extracts.** An unzip run twice produced a second copy of every CSV.
   Loading both would have placed the same complaint in the training pool and the
   sealed test set — leakage that inflates every accuracy figure invisibly.
   Removed, with a `Complaint ID` de-duplication as a second line of defence.
3. **Narrative publication wound down before the cut-off.** The share of complaints
   carrying a published narrative falls from 24.2% in Jul–Aug 2025 to a single
   narrative in the whole of August 2026.
4. **Category mix depends on the window chosen.** On Mar–Aug 2026 alone, credit
   reporting is 4.1% of complaints; across the full Jul 2025 – Aug 2026 window it is
   61.9%. Two researchers using different windows would reach different conclusions.

## Experimental design

The test set was drawn, checksummed and committed **before any model was built**, so
no result can have been tuned against it.

| Set | Size | Purpose |
|---|---|---|
| test | 2,000 | sealed; both methods scored on exactly these |
| dev | 200 | prompt design only |
| train pool | 646,057 | all training draws |

Both held-out sets are stratified on product, seed 42, with zero `Complaint ID`
overlap between the three sets (verified). SHA-256 fingerprints are recorded in
[`notes/checksums.txt`](notes/checksums.txt) and committed in
`a007d97 — Seal test and dev sets (seed 42)`.

## Method A — TF-IDF + logistic regression

`TfidfVectorizer(min_df=2, ngram_range=(1,2), sublinear_tf=True, max_features=200_000)`
into `LogisticRegression(max_iter=1000, class_weight="balanced")`. Trained at five
sizes drawn from the pool, three repeats at the smaller sizes, scored on the sealed
test set.

| Training examples | Accuracy | Macro-F1 |
|---|---|---|
| 100 | 0.7380 | 0.2409 |
| 500 | 0.8047 | 0.3914 |
| 2,000 | 0.8380 | 0.5201 |
| 10,000 | 0.8665 | 0.6652 |
| 50,000 | 0.8695 | 0.7018 |

**Majority-class baseline accuracy: 0.6190** — a model that reads nothing and always
predicts the largest category. Accuracy must be read against it.

Prediction cost: ~0.2 seconds per 1,000 complaints (Apple M4, CPU only).

### What the numbers show

**Accuracy saturates; macro-F1 does not.** Across the full range accuracy rises 13
points while macro-F1 rises 46. Between 10,000 and 50,000 examples accuracy gains
0.3 points and macro-F1 gains 3.7 — accuracy is dominated by the 61.9% category and
stops tracking what the model is actually learning.

**The choice of measure moves the headline by 10 points.** Macro-F1 across all 11
categories is 0.7018; across the 7 categories with at least 30 test examples it is
0.8040. The gap comes entirely from four categories measured on 7–27 complaints.
Per-category F1 is therefore reported with its test count.

**The dominant error looks like a labelling artefact, not a model failure.**
Credit reporting ↔ debt collection accounts for 94 of roughly 261 errors. A debt
sent to collections *and* reported to a credit bureau genuinely involves both
products, and the consumer had to pick one. This is being examined properly in the
Week 5 error analysis.

**The curve has not plateaued.** Macro-F1 was still rising at 50,000 examples, so if
Method B scores above ~0.70 the crossing point falls outside the measured range.
Extending to 100,000 and 200,000 is available (the pool holds 646,057).

## Repository layout

```
src/01_describe.py     category count table
src/02_filter.py       load 10 exports, clean, de-duplicate
src/03_split.py        create and seal test/dev/pool  (refuses to run twice)
src/04_method_a.py     Method A learning curve
notes/                 logbook, decisions, assumptions, sources, checksums
results/               every figure quoted above
data/splits/           test_set.parquet, dev_set.parquet  (train pool not tracked)
```

Raw exports (3.4 GB) and the training pool (346 MB) are not tracked. `src/02_filter.py`
and `src/03_split.py` regenerate them from the public archive.

## Reproducing

```bash
# download the 10 monthly exports into data/raw/ from the CFPB archive, then:
python src/02_filter.py
python src/01_describe.py
python src/03_split.py      # will refuse if splits already exist
python src/04_method_a.py
```

Package versions: `notes/environment.txt`.

## Remaining work

- Week 3 — design the prompt on the dev set, freeze it, run two LLMs on the test set
- Week 4 — token costs at published prices, labelling cost measured by timing, decision chart
- Week 5 — hand-audit 150–200 model/label disagreements
- Week 6 — report, one-page memo with the decision rule, reproducible code

## Sources

- [CFPB Consumer Complaint Database Narratives Archive](https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/)
- [CFPB Consumer Complaint Database field reference](https://cfpb.github.io/api/ccdb/fields.html)

## Running in Docker

The environment is pinned so the results can be reproduced without matching the
authoring machine's Python installation.

```bash
docker compose run --rm pipeline                           # verify the environment
docker compose run --rm pipeline python src/02_filter.py   # run a stage
```

`data/`, `results/` and `notes/` are bind-mounted, so outputs land on the host
exactly as if the scripts had run natively. The raw CFPB exports are not included
(3.4 GB) and must be downloaded into `data/raw/` first; `src/02_filter.py` and
`src/03_split.py` rebuild everything downstream of them.

**On numerical reproducibility.** The experimental design reproduces exactly: the
sealed test set is byte-identical (verify against `notes/checksums.txt`) and all
sampling uses a fixed seed. The arithmetic does not reproduce bit-identically
across processor architectures — results here were produced on arm64 (Apple M4),
and BLAS implementations differ on amd64, so figures may vary in roughly the
fourth decimal place.
