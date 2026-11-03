# Project Logbook — Complaint Routing: LLM vs Classical Classifier
Shaik Wajid Ali (AM25DXB013) · Supervisor: Dr. Debashis Guha

---

## 2026-11-03 (Day 1) — Setup, data, sealed splits

**Did:**
- Set up project folder, virtual environment, git repository.
- Downloaded 10 monthly CFPB exports (Jul 2025 – Aug 2026) from the FOIA
  narratives archive into data/raw/. Kept the original ZIPs.
- Verified the exports are monthly, not cumulative — no overlap between files.
- Filtered, described, and sealed the test and dev sets.
- Committed the sealed sets with their SHA-256 checksums.

---

### Data-quality findings (raise all three with Dr. Guha)

**1. Inconsistent date formats across exports.**
Nine of the ten files write `Date received` in ISO form (2026-03-09). The
August 2026 export uses DD/MM/YYYY (04/08/2026). Parsing the whole column
with one assumed format silently converts the mismatched month to nulls
rather than raising an error, which would have dropped that month without
any warning. Fixed by sniffing the format per file in src/02_filter.py.

**2. Duplicate CSVs from the unzip.**
The first unzip ran twice and produced a second copy of every file
("... 2.csv"), ~1.2 GB. If loaded, every complaint would have appeared twice
and the same complaint could have landed in both the training pool and the
sealed test set — train/test leakage that would have silently inflated every
accuracy figure. Duplicates deleted; src/02_filter.py also de-duplicates on
Complaint ID as a second line of defence. Re-unzipped later with `unzip -n`
to prevent recurrence.

**3. Narrative publication wound down sharply before the Aug 2026 stop.**
Share of complaints carrying a published narrative, by export:
  Jul–Aug 2025      234,402 / 968,761    = 24.2%
  Sep–Oct 2025      157,820 / 1,023,636  = 15.4%
  Nov–Dec 2025      134,641 / 1,009,132  = 13.3%
  Jan–Feb 2026       34,351 / 1,038,383  =  3.3%
  Mar 2026           21,640 / 614,945    =  3.5%
  Apr 2026           21,052 / 618,293    =  3.4%
  May 2026           17,528 / 619,940    =  2.8%
  Jun 2026           16,820 / 620,794    =  2.7%
  Jul 2026           10,002 / 672,036    =  1.5%
  Aug 2026                1 / 667,140    =  0.0002%
Within July 2026 the daily count falls from ~800 in the first week to 2 by
the 10th. August contains exactly one published narrative in 667,140
complaints. This is the run-up to the 14 Aug 2026 end of publication
(supervisor's third source). Two consequences for the project:
  - The dataset is weighted towards the second half of 2025.
  - The category mix shifts over the period (see below), so the window
    chosen materially changes the data.

**4. The category mix depends heavily on the window chosen.**
On Mar–Aug 2026 alone (87,043 complaints) credit reporting is only 4.1% and
debt collection dominates at 32.7%. On the full Jul 2025 – Aug 2026 window
(648,257 complaints) credit reporting is 61.9%. The brief's expectation that
credit reporting is a large share holds for the full window, not the narrow
one. Decision: use the full window (see notes/decisions.md).

---

### Numbers observed

Filter funnel (src/02_filter.py):
- raw rows across 10 monthly exports:        7,853,060
- with usable narrative + post-Aug-2023:       648,257   (8.3%)
- after de-duplicating Complaint ID:           648,257   (0 removed)
- date range of final dataset:            2025-07-01 to 2026-08-11
- product categories:                               11

Category counts (src/01_describe.py, saved to results/category_counts.csv):

| Product | n | % | median words | p90 words |
|---|---|---|---|---|
| Credit reporting or other personal consumer reports | 401,313 | 61.91 | 119 | 358 |
| Debt collection | 91,007 | 14.04 | 118 | 353 |
| Checking or savings account | 43,048 | 6.64 | 180 | 447 |
| Credit card | 42,275 | 6.52 | 193 | 450 |
| Money transfer, virtual currency, or money service | 21,098 | 3.25 | 166 | 405 |
| Mortgage | 14,987 | 2.31 | 237 | 615 |
| Vehicle loan or lease | 12,166 | 1.88 | 201 | 471 |
| Payday loan, title loan, personal loan, or advance loan | 8,707 | 1.34 | 171 | 416 |
| Student loan | 7,928 | 1.22 | 189 | 444 |
| Prepaid card | 3,382 | 0.52 | 145 | 387 |
| Debt or credit management | 2,346 | 0.36 | 131 | 382 |

- Largest category is 61.9% of the data. A model that always predicted
  "credit reporting" would score 61.9% accuracy while being useless. This is
  why macro-F1 is the primary measure and accuracy is reported alongside it.
- Narrative length: median 134 words, 90th percentile 382, max 6,392.

Test-set composition (2,000 complaints, stratified):
| Product | test n |
|---|---|
| Credit reporting or other personal consumer reports | 1,238 |
| Debt collection | 281 |
| Checking or savings account | 133 |
| Credit card | 130 |
| Money transfer, virtual currency, or money service | 65 |
| Mortgage | 46 |
| Vehicle loan or lease | 38 |
| Payday loan, title loan, personal loan, or advance loan | 27 |
| Student loan | 25 |
| Prepaid card | 10 |
| Debt or credit management | 7 |

LIMITATION TO REPORT: the four smallest categories have 27, 25, 10 and 7
test examples. Macro-F1 weights all 11 categories equally, so one complaint
flipping in the smallest category moves its F1 by ~14 points and the overall
macro-F1 by ~1.3 points. Per-category F1 must be reported with its test
count so readers can see which figures are thin.

---

### Splits sealed

**TEST SET SEALED 2026-11-03.** 2,000 complaints, stratified on product,
seed 42. NOT TO BE OPENED UNTIL METHOD A EVALUATION.

- test set:   2,000    sealed, both methods scored on exactly these
- dev set:      200    prompt design only
- train pool: 646,057  all training draws come from here

Verified: zero Complaint ID overlap between test, dev and pool; no duplicate
IDs within the test set; test proportions match the full data to 0.1pp.

SHA-256 (also in notes/checksums.txt, committed to git):
  test_set.parquet  c133f5ec6071ddc9288eef237f8d8e1b6d3a8e90625e6f30810522b7366c0bf7
  dev_set.parquet   387454a5704b4b3da1bb631efdac2c5909f9e59ffcf5c63aa409d9133693a353

Git commit: a007d97 "Seal test and dev sets (seed 42)"
The checksum is committed BEFORE any model was built, which is the evidence
that no result was tuned against the test set.

---

### Problems hit / how resolved
- zsh treats `#` literally in an interactive shell, so a pasted command with
  a comment containing an apostrophe left the shell waiting for a quote.
  Resolved by running commands without inline comments.
- src/02_filter.py crashed on a chunk where no complaint had a narrative:
  the empty column was typed as numeric and the string operation failed.
  Fixed by checking for an empty chunk before the string filter.
- src/01_describe.py was killed by the OS on 648k rows: `.str.split().str.len()`
  builds a Python list per narrative. Replaced with a space count, which is
  vectorised and uses far less memory.

### Open questions for Dr. Guha
1. I used the full Jul 2025 – Aug 2026 window (648,257 complaints) rather
   than Mar–Aug 2026 (87,043). The full window matches the brief's
   expectation about credit reporting, but is heavily imbalanced at 61.9%.
   Is that the right call?
2. The four smallest categories have 7–27 test examples. Should I report
   macro-F1 across all 11 categories as the headline, or also report a
   secondary macro-F1 restricted to categories with at least 30 test
   examples?
3. Should sub-product be used to disambiguate, or product only?
4. For the Week 5 error analysis, is a single rater (me) acceptable, or do
   you want a second rater on a subsample?

### Next session starts with
- src/04_method_a.py — the Method A learning curve at 100, 500, 2,000,
  10,000 and 50,000 training examples, three repeats at the smaller sizes.
