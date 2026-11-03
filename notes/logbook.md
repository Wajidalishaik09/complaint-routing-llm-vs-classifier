# Project Logbook — Complaint Routing: LLM vs Classical Classifier
Shaik Wajid Ali (AM25DXB013) · Supervisor: Dr. Debashis Guha

---

## 2026-11-03 (Day 1) — Setup, download, filter, seal splits

**Did:**
- Set up project folder, virtual environment, git repository.
- Downloaded six monthly CFPB exports (Mar–Aug 2026) from the FOIA
  narratives archive into data/raw/. Kept the original ZIPs.
- Verified the exports are monthly, not cumulative — no overlap between files.
- Filtered, described, and sealed the test and dev sets.

**Data-quality findings (IMPORTANT — mention both to Dr. Guha):**

1. **Inconsistent date formats across exports.** Five of the six files write
   `Date received` in ISO form (2026-03-09). The August 2026 export uses
   DD/MM/YYYY (04/08/2026). Parsing the whole column with one assumed format
   silently converts the mismatched month to nulls rather than raising an
   error, which would have dropped all of August from the dataset without
   any warning. Fixed by sniffing the format per file in src/02_filter.py.

2. **Duplicate CSVs from the unzip.** Unzipping produced a second copy of
   every file ("... 2.csv"), ~1.2 GB. If loaded, every complaint would have
   appeared twice, and the same complaint could have landed in both the
   training pool and the sealed test set — train/test leakage that would
   have silently inflated every accuracy figure in the project. Duplicates
   deleted; src/02_filter.py also de-duplicates on Complaint ID as a second
   line of defence.

**Numbers observed:**

Filter funnel (from src/02_filter.py):
- raw rows across 6 monthly exports:       ______
- with usable narrative + post-Aug-2023:   ______
- after de-duplicating Complaint ID:       ______
- date range of final dataset:             ______ to ______
- number of product categories:            ______

Rows per file:
| File | Date format | Rows in | Kept |
|---|---|---|---|
| CCDB_Export_16_March_2026.csv | ISO | | |
| CCDB_Export_17_April_2026.csv | ISO | | |
| CCDB_Export_18_May_2026.csv | ISO | | |
| CCDB_Export_19_June_2026.csv | ISO | | |
| CCDB_Export_20_July_2026.csv | ISO | | |
| CCDB_Export_21_August_2026.csv | DD/MM/YYYY | | |

Category counts (from src/01_describe.py — paste the table):
```
(paste here)
```

- Largest category as % of data: ______
  => this is why macro-F1 is reported alongside accuracy; a model that
     always predicted this one category would score well on accuracy
     and badly on macro-F1.
- Categories with under 200 examples: ______
  => note in the report's Limitations section.
- Narrative length: median ______ words, 90th percentile ______

**Splits sealed:**
- TEST SET SEALED 2026-11-03. 2,000 complaints, stratified on product,
  seed 42. CHECKSUM RECORDED IN notes/checksums.txt AND COMMITTED TO GIT.
  NOT TO BE OPENED UNTIL METHOD A EVALUATION.
- Dev set: 200 complaints, prompt design only.
- Train pool: ______ complaints.

**Problems hit / how resolved:**
-

**Open questions for Dr. Guha:**
1. Is the post-Aug-2023 cut-off right, or should I go further back to get
   more examples in the rare categories?
2. Should sub-product be used to disambiguate, or product only?
3. For the Week 5 error analysis, is a single rater (me) acceptable, or do
   you want a second rater on a subsample?
4. Should I flag the August date-format inconsistency to anyone at CFPB, or
   just document it?

**Next session starts with:**
- Running src/04_method_a.py (the Method A learning curve) and reading
  results/learning_curve.csv.

---
