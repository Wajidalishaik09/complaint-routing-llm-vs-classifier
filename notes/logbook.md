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

### Environment note (Day 1, later)
The project venv was never created — the command was lost when zsh treated a
pasted `#` comment literally. The scripts run under the existing Anaconda
`base` environment, which already provides pandas, scikit-learn, matplotlib
and pyarrow. Because that environment is shared rather than project-specific,
exact package versions must be exported to notes/environment.txt and
committed for the reproducibility deliverable.

Also noted: piping python output into `tee` buffers stdout, so a long run
appears to produce nothing. Use `python -u` for unbuffered output.

---

## 2026-11-03 (Day 1, evening) — Method A learning curve complete

Week 2 deliverable finished on Day 1.

**Did:** ran src/04_method_a.py — TF-IDF + logistic regression at 100, 500,
2,000, 10,000 and 50,000 training examples, three repeats at the three
smaller sizes, all scored on the sealed 2,000-complaint test set.

### Learning curve (results/learning_curve.csv)

| n | accuracy | macro-F1 | macro-F1 min | macro-F1 max | sec/1000 predict |
|---|---|---|---|---|---|
| 100 | 0.7380 | 0.2409 | 0.2132 | 0.2618 | 0.131 |
| 500 | 0.8047 | 0.3914 | 0.3355 | 0.4384 | 0.142 |
| 2,000 | 0.8380 | 0.5201 | 0.5148 | 0.5274 | 0.160 |
| 10,000 | 0.8665 | 0.6652 | — | — | 0.176 |
| 50,000 | 0.8695 | 0.7018 | — | — | 0.197 |

Fit times: 1–3s at the small sizes, 10s at 10,000, 50s at 50,000.
Prediction cost is ~0.2 seconds per 1,000 complaints (Mac M4, CPU only).

**Majority-class baseline accuracy = 0.6190.** A model that always predicted
"credit reporting" and read no text at all would score 0.619. The 100-example
model's 0.738 accuracy is therefore only 12pp better than reading nothing,
while its macro-F1 of 0.241 shows it is barely functioning. This is the
concrete justification for reporting macro-F1 as the primary measure.

### Finding: accuracy saturates, macro-F1 does not

From 100 to 50,000 examples accuracy rises 13pp (0.738 -> 0.870) but
macro-F1 rises 46pp (0.241 -> 0.702), nearly tripling. From 10,000 to 50,000
accuracy gains only 0.3pp while macro-F1 still gains 3.7pp. Accuracy is
saturated by the 61.9% dominant category; macro-F1 is what actually tracks
the model learning the rare categories.

### RISK TO THE MAIN DELIVERABLE: the curve has not plateaued

Macro-F1 is still climbing at 50,000 (0.6652 -> 0.7018). If Method B scores
above ~0.70 macro-F1, the crossover point lies beyond the measured range and
the answer becomes "more than 50,000 examples" rather than a specific N,
which substantially weakens the decision rule the memo requires.
Mitigation available: the training pool holds 646,057 complaints, so the
curve can be extended to 100,000 and 200,000. Decide after the Week 3 LLM
result, since the need depends on where the LLM line falls.

### Per-category results at 50,000 (results/method_a_per_category.csv)

| Category | test n | precision | recall | F1 |
|---|---|---|---|---|
| Credit reporting or other personal consumer reports | 1,238 | 0.978 | 0.899 | 0.937 |
| Debt collection | 281 | 0.741 | 0.875 | 0.803 |
| Checking or savings account | 133 | 0.791 | 0.797 | 0.794 |
| Credit card | 130 | 0.710 | 0.846 | 0.772 |
| Money transfer, virtual currency, or money service | 65 | 0.736 | 0.815 | 0.774 |
| Mortgage | 46 | 0.778 | 0.913 | 0.840 |
| Vehicle loan or lease | 38 | 0.683 | 0.737 | 0.709 |
| Payday loan, title loan, personal loan, or advance loan | 27 | 0.436 | 0.630 | 0.515 |
| Student loan | 25 | 0.655 | 0.760 | 0.704 |
| Prepaid card | 10 | 0.750 | 0.300 | 0.429 |
| Debt or credit management | 7 | 1.000 | 0.286 | 0.444 |

### Finding: the measure chosen moves the headline by 10 points

- macro-F1 across all 11 categories:                    0.7018
- macro-F1 across the 7 categories with >=30 test n:    0.8040

The 10pp gap comes entirely from four categories with 7–27 test examples.
"Debt or credit management" has precision 1.000 and recall 0.286 — it made
two predictions, both correct, and missed five. On seven examples that is
noise, not a measurement. This is concrete evidence for open question 2:
the choice of measure will move the break-even estimate materially, so
Dr. Guha should decide which is the headline.

### Finding: the dominant error is a genuine dual-product case

Top confusions at 50,000:
  76  true=Credit reporting  -> predicted=Debt collection
  20  true=Credit reporting  -> predicted=Credit card
  18  true=Debt collection   -> predicted=Credit reporting
  12  true=Checking/savings  -> predicted=Credit card
  10  true=Money transfer    -> predicted=Checking/savings

Credit reporting <-> debt collection accounts for 94 of roughly 261 errors.
A debt sent to a collections agency and also reported to a credit bureau
genuinely involves both products; the consumer selected one. This is the
"genuinely two products" bucket of the Week 5 error analysis, identified
with evidence in Week 2. Read a sample of these 94 before Week 5.

### Next session starts with
- `conda list --export > notes/environment.txt` for the reproducibility
  deliverable (running in Anaconda base, not an isolated venv).
- Plot the learning curve.
- API account, spending cap, and prompt v1 on the 200-complaint dev set.

---

## 2026-11-05 — Re-read the brief against the code; two corrections

**Found:** the 3 Nov run deviated from the brief in two ways.
1. Data window: ten monthly exports (Jul 2025 – Aug 2026) instead of the
   brief's "March to August 2026". Narrowed to the six Mar–Aug 2026 exports.
2. Test set: drawn stratified on product; the brief says "drawn at random".
   Re-drawn at random (seed 42).

**Result:** 87,043 complaints, 11 categories (src/02_filter.py log in
results/filter_log.txt). Debt collection is now the largest category (32.7%);
credit reporting is 4.1%. New sealed checksums in notes/checksums.txt.
The 3 Nov splits are kept in archive_v1_stratified/ for the audit trail.

---

## 2026-11-10 — Filter fix, API setup, prompt v1 → v2, Method A re-run

**Filter.** Removed the 20-character minimum-narrative filter so the code
matches the brief ("keep only complaints that have a narrative"). Checked on
all six exports: 0 of 87,043 narratives were ≤20 characters, so the data and
the sealed sets are unchanged.

**API and spending cap (week 1 item).** Google Gemini API via AI Studio.
₹1,000 prepaid balance (2 × ₹500 UPI), auto-reload off; ₹1,000/month budget
alert with credits excluded. Account moved from the Free tier to Paid Tier 1
during the day. Credits on the billing account: ₹28,569 free trial (to 9 Feb
2027) + 4 × ₹952.30 Developer Program credits. Details in notes/assumptions.md.

**Models.** gemini-3.5-flash-lite (inexpensive, thinking minimal) and
gemini-3.8-flash (higher-priced, thinking low); temperature 0. Reasons and
rejected alternatives in notes/decisions.md. Prices read from
aistudio.google.com/docs/pricing on 10 Nov 2026.

**Pipeline trial (brief: 20 before 2,000).** First 20 dev complaints on both
models (Free tier). 0 invalid answers. Found and fixed: macro-F1 label set,
no per-call timeout (a stalled call hung the run), 504 not retried.

**Prompt design on the dev set only (200).**
| | Flash-Lite acc / macro-F1 | Flash acc / macro-F1 |
|---|---|---|
| v1 | 0.760 / 0.625 | 0.770 / 0.640 |
| v2 | 0.835 / 0.670 | 0.845 / 0.682 |
v2 adds one routing rule for Debt collection vs Credit reporting, the main
dev error (16–17 of ~47 errors under v1). The adoption rule (macro-F1 +0.02 on
both models, no accuracy drop) was written down before v2 was run; it was met.
Stopped at v2 to avoid fitting the 200 dev complaints. Disclosure for the
report: the Debt collection ↔ Credit reporting confusion had also appeared in
the superseded 3 Nov Method A test results. Total dev API cost at published
prices: $0.46 (≈ ₹44).

**Method A re-run on the corrected split.** The 3 Nov learning curve was
scored on the superseded test set; re-run on the sealed 5 Nov split (after v2
was adopted). Confusion matrix now taken from the n=50,000 run rather than the
best-scoring run.
| n | accuracy | macro-F1 (mean) |
|---|---|---|
| 100 | 0.576 | 0.375 |
| 500 | 0.703 | 0.523 |
| 2,000 | 0.762 | 0.626 |
| 10,000 | 0.809 | 0.741 |
| 50,000 | 0.837 | 0.781 |
Majority-class baseline (always "Debt collection"): 636/2,000 = 0.318.
Curve still rising at 50,000; if the LLMs score above ~0.78 macro-F1 the
break-even lies beyond the measured range (pool has 84,843, so it can be
extended). Top confusions: Checking ↔ Money transfer, Debt collection →
Credit reporting, Credit card → Checking.

**Note:** README.md and the 3 Nov logbook entries still quote the superseded
v1 figures (61.9% credit reporting, 0.7018 macro-F1, 0.619 baseline). They are
historical; the figures above are current. *(Resolved later on 10 Nov: README
rewritten with current figures in commit d5a9cdc. The 3 Nov logbook entries
are left as written, as the historical record.)*

### Next
- Freeze prompt v2 (git commit).
- Step C: run frozen v2 once on the 2,000 test complaints, both models
  (needs approval; save pricing-page screenshot that day).
- Friday: one-to-one with Dr. Guha — category table, sealed test set, open
  questions (six files for Mar–Aug, macro-F1 headline, extending the curve).

## 2026-11-10 (evening) — Step C: frozen v2 run once on the test set; audit

**Prompt frozen** in commit e5f2d53 (15:00 UTC), sha256 1bf48dfa8c2a…
Both test runs started after it (15:05 UTC) and every JSONL row carries that
prompt hash. The prompt has not changed since.

**Test runs (2,000 complaints each, run once, nothing changed afterwards):**
| Model | accuracy | macro-F1 | invalid | API errors | mean s/call | wall time |
|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite (thinking minimal) | 0.8275 | 0.7532 | 0 | 0 | 0.84 | 1,684 s |
| gemini-3.8-flash (thinking low) | 0.8425 | 0.7659 | 0 | 0 | 2.86 | 5,714 s |
Tokens recorded from the API: input 1,540,356 for each model; output 7,705
(Flash-Lite) and 186,476 output + thinking (Flash). The two models give the
same answer on 90.6% of test complaints. Raw responses:
results/method_b/test_*_v2.jsonl. Costs and timings are week 4 work.

**Audit against the brief (before building the week 3 table).** Checked:
test/dev checksums match the committed ones; 2,000 + 200 + 84,843 = 87,043
with zero Complaint ID overlap; split code is a plain random draw (seed 42);
no empty narratives; all dates 1 Mar – 11 Aug 2026; XXXX kept; Method A drew
only from the pool; the four dev-run files contain dev IDs only (no test
complaint was used in prompt design); both test files hold exactly the 2,000
test IDs with matching labels, temperature 0, finish reason STOP. Scores were
re-computed with an independent script (sklearn defaults) and match.

**Gaps found and fixed:** (1) week 1 "examples" were missing — added
src/03b_examples.py and results/category_examples.md (one per category, from
the training pool only); (2) run-day prices marked final in
notes/assumptions.md; (3) superseded 3 Nov rows in notes/decisions.md marked
as superseded with current figures; (4) stale print label in
src/01_describe.py; (5) disclosure added that the 20-complaint trial ran on
the Free tier before the prepaid cap existed (no charge possible).

**Week numbering.** The brief gives no start date. Counting from Day 1
(3 Nov), 10 Nov is week 2; the week 1–3 work is complete. To confirm with
Dr. Guha.

### Next
- Save a screenshot of aistudio.google.com/docs/pricing (run-day prices).
- Week 3 table: both methods' test scores (needs approval).
- Update README status after the table.

## 2026-11-10 (late) — Week 3 table built

Built src/06_week3_table.py → results/week3_table.md and .csv: one table with
both methods' test scores (brief, week 3). It reads saved outputs only — no
training, no API calls — and checks each LLM file holds exactly the 2,000
test IDs. Figures shown to 4 decimals to avoid rounding mismatches (e.g.
0.3745 and 0.8085). README updated: status, week 3 section, layout,
remaining work.

Run-day prices recorded in notes/evidence/pricing_2026-11-10.md (page text
retrieved 10 Nov 2026); a manual screenshot is still to be added.

### Next (week 4, after approval)
- Confusion matrix per LLM; cost and time per 1,000 from recorded tokens.
- Time myself labelling 50 complaints; find a cited analyst wage.
- Decision chart.

## 2026-11-14 — Rebuild on the longer window: download and filter (step 2)

**Why.** At the 13 Nov one-to-one Dr. Guha said six months (Mar–Aug 2026) is
not enough and asked for a much longer window (about six years). The brief
keeps only complaints received after August 2023, so the longest usable window
is Sep 2023 – Aug 2026 (17 exports). Decision logged in notes/decisions.md.
The completed six-month version is kept as a baseline: git tag
`six-month-baseline` (commit 0f34af1), plus copies of its non-git data files
(`data/interim/filtered_6month_MarAug2026.parquet`,
`data/splits/train_pool_6month_MarAug2026.parquet`).

**Download.** Exports 5–11 (Sep 2023 – Jun 2025) from files.consumerfinance.gov,
≈521 MB zipped; zip integrity tested, one CSV each, SHA-256 in
data/raw/SHA256SUMS_exports_5_to_11.txt. All 17 files share one column layout;
only the August 2026 file uses DD/MM/YYYY dates.

**Filter (src/02_filter.py, same rules as before).**
- raw rows across 17 exports: 13,495,502
- with a narrative + received after Aug 2023: 2,323,440
- after de-duplicating Complaint ID: 2,323,440 (0 removed)
- dates 2023-09-01 to 2026-08-11 · 11 categories · runtime 29 s, peak memory 6.6 GB
Full per-file funnel: results/filter_log.txt.

**Category mix changes a lot.** Credit reporting is now 71.7% (1,665,304) —
the "large share" the brief expects — and Debt collection 9.6%. The smallest
categories are Prepaid card 0.44% and Debt or credit management 0.24%, so a
random 2,000 test set is expected to hold only about 9 and 5 of them: their
per-category F1 will be very noisy. To raise with Dr. Guha before sealing.

**Overlap with the old sets.** All 200 old dev complaints and all 2,000 old
test complaints fall inside the new window. The old dev complaints were used
for prompt design, so they must be excluded from the new test set (step 4).

## 2026-11-14 — Describe the new data (step 3)

`src/01_describe.py` on 2,323,440 complaints → results/category_counts.csv,
results/narrative_lengths.png, log in results/describe_log.txt.
- Credit reporting 71.67% · Debt collection 9.59% · Checking 4.78% · Credit
  card 4.71% · Money transfer 3.78% · Mortgage 1.64% · Vehicle 1.18% · Student
  loan 1.15% · Payday/personal loan 0.81% · Prepaid card 0.44% · Debt or
  credit management 0.24%.
- Majority-class baseline (always "Credit reporting") ≈ 0.717 expected
  accuracy — far higher than the six-month window's 0.318, so accuracy alone
  says even less here; macro-F1 matters more.
- Five categories are expected below 30 complaints in a random 2,000 test set
  (Vehicle ~24, Student ~23, Payday ~16, Prepaid ~9, Debt mgmt ~5).
- Narrative length: median 114 words, 90th percentile 357, max 6,617.

Examples: `src/03b_examples.py` now draws one example per category from the
filtered data (seed 42) BEFORE the split and saves their 11 IDs to
results/category_examples_ids.txt; the split must exclude them from test and
dev, so nothing read during description is ever scored.

## 2026-11-14 — New test and dev sets sealed (step 4)

`src/03_split.py`, seed 42, drawn at random as the brief specifies, from the
2,323,440 complaints in the Sep 2023 – Aug 2026 window.
- test 2,000 · dev 200 · training pool 2,321,240 (sum = filtered total)
- zero Complaint ID overlap between the three sets; their union equals the
  filtered data exactly
- 211 complaints were kept out of the test and dev draws and placed in the
  pool: the 200 six-month dev complaints (used to design prompts v1/v2) and
  the 11 category examples. Verified: 0 of them in test or dev.
- 2 of the 2,000 six-month test complaints fall in the new test set by chance;
  allowed, since they were only ever scored, never used for tuning.
- All 11 categories appear in every set. Test counts: Credit reporting 1,437,
  Debt collection 183, Checking 101, Credit card 92, Money transfer 70,
  Mortgage 31, Student loan 25, Vehicle 25, Payday 18, Prepaid 11, Debt or
  credit management 7. Dev has only 1 complaint each of Prepaid card and Debt
  or credit management.
- Log: results/split_log.txt. SHA-256 in notes/checksums.txt:
  test 0f5fe312…, dev 059c06cc…
- The six-month sets are archived in archive_6month/ with their checksums
  (verified identical).

## 2026-11-14 — Method A on the new data (step 5)

`src/04_method_a.py` on the new pool (2,321,240) and sealed test set (2,000),
sizes 100, 500, 2,000, 10,000, 20,000, 30,000, 50,000, 100,000 (three draws at
the three smallest). Runtime 2 min. Outputs: results/learning_curve.csv,
method_a_raw.csv, method_a_confusion.csv, method_a_per_category.csv,
method_a_log.txt.

| n | accuracy | macro-F1 (mean) | macro-F1 range |
|---|---|---|---|
| 100 | 0.754 | 0.210 | 0.187–0.248 |
| 500 | 0.818 | 0.372 | 0.353–0.404 |
| 2,000 | 0.837 | 0.501 | 0.444–0.537 |
| 10,000 | 0.865 | 0.658 | — |
| 20,000 | 0.864 | 0.661 | — |
| 30,000 | 0.867 | 0.690 | — |
| 50,000 | 0.869 | 0.691 | — |
| 100,000 | 0.869 | 0.698 | — |

- Majority baseline (always Credit reporting): 1,437/2,000 = 0.7185. Accuracy
  at 100 labels (0.754) is barely above it; macro-F1 shows the real learning.
- The curve flattens: macro-F1 +0.007 from 50,000 to 100,000 (it was still
  rising in the six-month version).
- Per category at n=100,000 (largest size, fixed in advance): Credit reporting
  F1 0.930, Money transfer 0.832, Mortgage 0.824, Checking 0.804, Student
  0.793, Debt collection 0.736, Prepaid 0.737 (11 test), Credit card 0.658,
  Vehicle 0.588, Payday 0.550, Debt or credit management 0.222 (7 test).
  Macro-F1 over the 6 categories with ≥30 test complaints: 0.797.
- Top confusions at 100,000: Credit reporting → Debt collection 75,
  Credit reporting → Credit card 41, Debt collection → Credit reporting 19.
- Single draws at 10,000+ mean small differences (e.g. 20,000 vs 10,000) are
  within draw-to-draw noise.

## Step 7 — single test run of frozen v2, both models (16–17 Nov 2026)
Prompt v2 (sha256 1bf48dfa8c2a, frozen in e5f2d53), test set checksum-verified
before the run. Prices: notes/evidence/pricing_2026-11-16.md.

| Model | accuracy | macro-F1 (11) | invalid | mean in / out / thinking tok | s/call | cost |
|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite (minimal) | 0.760 | 0.668 | 1 | 715 / 5.4 / 0 | 0.86 | ≈ $0.46 |
| gemini-3.8-flash (low) | 0.832 | 0.742 | 0 | 715 / 5.7 / 94 | 2.86 | ≈ $1.82 |

Flash-Lite's invalid answer: "Debt reporting or other personal consumer
reports" — counted as wrong, not corrected. The models agree on 88.1% of test
complaints. Largest error for both: Credit reporting → Debt collection (250
Lite, 161 Flash), the v2 routing rule over-firing as seen on dev.

Interruption (disclosed): the Flash run stopped at 1,961 answers on 16 Nov
22:33 (+04) when the AI Studio project hit its monthly spending cap (429
RESOURCE_EXHAUSTED; 5 failed calls kept in the JSONL as error rows). The user
raised the cap and on 17 Nov the same command resumed, skipping the 1,961
saved answers and sending only the 39 missing complaints with identical
prompt and settings. No complaint was scored twice; nothing was changed after
seeing results.

## Step 8 — results table with the brief's four measures (17 Nov 2026)
`src/06_week3_table.py` renamed to `src/06_results_table.py` (deadlines and
week numbering dropped; the table now holds more than the week 3 measures).
The old six-month `results/week3_table.*` were removed; they remain in tag
`six-month-baseline`. Outputs: results/results_table.{csv,md},
results/method_b_confusion_<model>.csv, results/confusion_matrices.png.

Checked: each confusion matrix sums to 2,000; diagonals 1,737 / 1,520 / 1,663
give accuracy 0.8685 / 0.760 / 0.8315, matching the runs. LLM cost per 1,000:
Flash-Lite $0.228, Flash $0.910 (recorded tokens × 16 Nov prices). Time per
1,000: Method A 0.06–0.10 s (prediction), Flash-Lite 857 s, Flash 2,858 s
(mean call time, one call at a time). Method A labelling cost pending
(50-complaint timing + cited wage).

Reading: on macro-F1 Flash-Lite (0.668) sits between Method A at 20k (0.661)
and 30k (0.690); Flash (0.742) is above Method A at every measured size up to
100k (0.698). On accuracy Method A is ahead of both LLMs from 2,000 examples.
README rewritten for the Sep 2023 – Aug 2026 data.

## Step 9 — labelling time and analyst wage for Method A's cost (17 Nov 2026)
Timed myself labelling 50 complaints from the training pool (seed 2027; none
from test, dev or the 11 examples) with `src/07_labelling_page.py`: active
time only, the consumer's label hidden. Mean 46.0 s, median 25.9 s, total
38.3 min, median reading speed 192 words/min (1 item above 500), agreement
with the consumer's label 42/50. A first trial of 50 was discarded (too fast
to be reading) and deleted.

Wage: BLS OEWS May 2025, banks and credit unions (NAICS 5220A1), hourly
mean — Customer Service Representatives $24.01 (main), Compliance Officers
$46.79 (high case). Evidence: notes/evidence/bls_wages_2026-11-17.md.

Labelling cost = seconds × wage ÷ 3,600:

| Wage | 46.0 s (mean) | 25.9 s (median) |
|---|---|---|
| $24.01 | $0.307 per complaint, $306.79 per 1,000 | $0.173, $172.74 per 1,000 |
| $46.79 | $0.598 per complaint, $597.87 per 1,000 | $0.337, $336.63 per 1,000 |

## Step 10 — labelling cost in the results table; four break-evens (17 Nov 2026)
`src/08_break_even.py` (new) computes each break-even separately: the first
measured size at which Method A reaches the LLM's score and stays there. The
measured bracket is the answer; a log-linear interpolation between the two
bracketing points is reported as an estimate, labelled as interpolated.
Output: results/break_even.{csv,md}. `src/06_results_table.py` now fills
Method A's cost cell with the one-off labelling cost of that training size
(46.0 s × wage ÷ 3,600; $24.01 main, $46.79 high).

| Comparison | Measured bracket | Interpolated | Labelling cost, upper bracket ($24.01 / $46.79) | Same money routes |
|---|---|---|---|---|
| Accuracy vs Flash-Lite (0.7600) | 100–500 | ~115 | ~$153 / $299 | ~673,000 / 1,310,000 |
| Accuracy vs Flash (0.8315) | 500–2,000 | ~1,340 | ~$614 / $1,200 | ~674,000 / 1,310,000 |
| Macro-F1 vs Flash-Lite (0.6682) | 20,000–30,000 | ~22,100 | ~$9,200 / $17,900 | ~40,400,000 / 78,700,000 |
| Macro-F1 vs Flash (0.7417) | no crossing up to 100,000 | — | — | — |

Per-run check of the brackets: accuracy vs Flash-Lite 3/3 runs below at 100
and 3/3 above at 500; accuracy vs Flash 3/3 below at 500 but only 2/3 above
at 2,000 (one run 0.8295), so that crossing sits near the top of its bracket;
the macro-F1 sizes have one run each.

Macro-F1 vs Flash is a finding: Method A goes 0.6913 (50,000) → 0.6976
(100,000), +0.0063 for twice the labels, flat 0.0441 below Flash. On macro-F1
the capable LLM is not overtaken at any size measured; more data of the same
kind is not closing the gap.

Labels per category (labels ÷ 11, average) and in the rarest category (Debt
or credit management, 0.24% of the pool): ~1 rarest-category example at 500
labels, ~5 at 2,000, ~48–72 at 20,000–30,000.

Rounding: three significant figures in every report (timing rests on 50
complaints); full precision kept in results/break_even.csv. Median-to-high
band: $173–$598 per 1,000 labels.

Arithmetic checked by hand (bc): mean time = 2,299.79 s ÷ 50 = 45.9958 s;
2,000 × 45.9958 ÷ 3,600 × 24.01 = $613.53 → "about $614", matching the
script; ÷ Flash's $0.91014525 per 1,000 × 1,000 = 674,104 complaints →
"about 674,000", matching the script.

### Step 10, revised after review (17 Nov 2026)
- Accuracy vs Flash-Lite: the three draws at 100 labels span 0.7465–0.7590
  (all below 0.7600, the highest by 0.0010; they do not straddle it) and at
  500 span 0.8075–0.8255 (all above). Flash-Lite sits 0.0057 above the mean
  at 100, less than half the 0.0125 run-to-run range there, so the crossing
  is inside the noise: reported as "just above 100 labels", interpolated
  figure (~115) no longer quoted. Rule written into src/08_break_even.py.
- Accuracy vs Flash: one of three draws at 2,000 (0.8295) is below Flash
  (0.8315); the result now reads "around 2,000, not by 2,000" in the table
  itself, not as a footnote.
- break_even.md and README now open with the headline: matching even
  Flash-Lite on macro-F1 needs 20,000–30,000 labels; 30,000 cost about
  $9,200, the price of routing about 40 million complaints through
  Flash-Lite; Flash is never matched.
- The near-equal 673,000 / 674,000 volumes noted as a coincidence (cost
  ratio 3.99 vs label ratio 4), not a finding.
- Draft two-part decision rule added to the README for the memo.

## Step 11 — main branch updated; decision chart (17 Nov 2026)
main fast-forwarded from 3193c66 (5 Nov) to 3bcd233 with `git merge
--ff-only` (no merge commit; tag six-month-baseline still 0f34af1) and
pushed to GitHub. Five modified Method A files in the main checkout were
discarded first: compared with the six-month-baseline tag, every accuracy and
macro-F1 value was identical; only timing columns differed (re-run jitter).

Decision chart (brief, "The decision chart"): `src/09_decision_chart.py` →
results/decision_chart.{png,svg}. Macro-F1 against labelled examples (log
scale) for Method A, min–max bars for the three draws at 100/500/2,000; the
two LLMs as horizontal lines labelled with their cost per 1,000; top axis =
one-off labelling cost at 46.0 s × $24.01/hour. Flash-Lite crossing: shaded
20,000–30,000 bracket, interpolated ~22,100 shown hollow and labelled as
interpolated. Flash: "never reaches at any size measured", gap 0.044 shown.
Method C not run. Colours checked with the dataviz palette validator (all
checks pass; the aqua line is below 3:1 contrast, so every line is directly
labelled).

Revision after review (17 Nov 2026): the "never reaches Flash" note moved to
the empty upper-left area with a horizontal leader, so the two leader lines no
longer cross; the 0.044 gap arrow kept at the 100,000 point (the gap is
measured there; at 50,000 it would be 0.050) with the x-axis widened and the
gap labelled directly. Companion accuracy chart added
(results/accuracy_chart.{png,svg}), same layout and LLM lines: Flash-Lite
overtaken just above 100 labels (no point estimate), Flash around 2,000, not
by 2,000 (one of three draws at 2,000 below Flash, visible in its bar).

## Step 12 — accuracy chart baseline; blind error-analysis queue (17 Nov 2026)
Accuracy chart: majority-class baseline (always "Credit reporting", 0.7185)
added as a grey dotted line; Flash-Lite's 0.760 is 4.15 points above it.
Not added to the macro-F1 chart (far below its plotted range).

Error analysis set up blind, before any test complaint was read. Rubric with
dev-set worked examples written into notes/decisions.md first.
`src/10_error_sample.py`: Method A test predictions at n=100,000 regenerated
with the original recipe (seed 1000) and checked to reproduce
results/method_a_confusion.csv exactly (saved as
results/method_a_test_predictions.csv). Disagreement pools: Flash 337,
Flash-Lite 479 (its INVALID answer excluded), Method A 263. Drawn at random
within each method (seed 42): 90 + 90 + 60 = 240; identical (complaint, model
label) pairs merged → 203 items on 201 complaints, in one random queue.
Floor (≥150 LLM and ≥50 Method A disagreements) at item 178.
`src/10_review_page.py` → errors/review_page.html (copy in the main folder's
"Error review/" for opening by double-click): complaint, consumer's label and
model's label only; verdict buttons for the three groups plus "doesn't fit"
(note required); active-time clock; undo; saved in the browser. The method
key is in errors/key/queue_key.csv, not to be opened until adjudication ends.

## Step 13 — report draft, all sections except error analysis (18 Nov 2026)
report/report_draft.md: Question, Data, Methods, Results, Error Analysis
(placeholder listing its contents), Limitations, and a table of the source
file for every table and figure. New traceable tables built from saved
outputs by src/11_report_tables.py: results/per_category_f1.csv (all three
methods, with test counts and macro-F1 over all 11 and over the 6 with ≥30
test complaints) and results/narrative_share_by_export.csv (from
results/filter_log.txt). Six-month category counts copied from tag
six-month-baseline to archive_6month/results/category_counts.csv.

New observation from the per-category table: over the 6 categories with ≥30
test complaints Method A (0.797) scores above Flash (0.782) and Flash-Lite
(0.717); Flash's overall macro-F1 lead comes from the five thin categories.

Number check: every figure in the draft was matched by script against the
files in results/ and notes/; the 20 not found verbatim were checked by hand
(roundings of 4-decimal values, two derived differences, section numbers).

## Step 14 — paired bootstrap on the test set (18 Nov 2026)
`src/12_bootstrap.py` → results/bootstrap.{csv,md}. 10,000 resamples of the
2,000 test complaints, seed 20261118, the same resample for all three methods
(paired). Point estimates reproduce the report exactly. Empty categories left
out of that resample's macro average for all methods: 9 of 10,000 resamples,
all Debt or credit management.

| Paired difference | Point | 95% interval | Share first ahead |
|---|---|---|---|
| Flash − Method A, macro-F1 all 11 | +0.0440 | −0.0014 to +0.0936 | 97.1% |
| Flash − Method A, macro-F1 6 large | −0.0154 | −0.0416 to +0.0117 | 12.9% |
| Flash − Method A, accuracy | −0.0370 | −0.0540 to −0.0205 | 0.0% |
| Method A − Flash-Lite, macro-F1 all 11 | +0.0295 | −0.0174 to +0.0750 | 89.2% |
| Method A − Flash-Lite, macro-F1 6 large | +0.0805 | +0.0535 to +0.1087 | 100.0% |
| Method A − Flash-Lite, accuracy | +0.1085 | +0.0905 to +0.1270 | 100.0% |

Flash's macro-F1 lead over Method A is not separated at 95% (interval
includes zero). Report updated: Section 4.2 sentence, Section 4.3 bootstrap
subsection and Debt collection paragraph (Method A 0.736 vs Flash 0.528 and
Flash-Lite 0.448 on 183 complaints), new limitation that the intervals cover
test-set sampling only.

## Step 15 — decision rule revised after the bootstrap (18 Nov 2026)
The earlier draft rule ("for rare categories use the LLM at any volume") is
withdrawn: on the 6 well-measured categories the methods are not separated,
and on all 11 the interval on Flash − Method A marginally includes zero.
New rule, now in the report (Section 4.2) and README:
"Label about 2,000 complaints and use the classifier. It routes more
complaints correctly than either LLM — a lead that held in every one of
10,000 resamples — and costs essentially nothing to run. On rare categories
the evidence does not separate the two methods, so if rare-category accuracy
is critical, run both on your own complaints before committing."
Wording rule for report, memo and slides: Flash is ahead in 97.1% of
resamples, but the 95% interval marginally includes zero, so the difference
is suggestive rather than established (neither "Flash wins" nor "no
difference"). Decision chart: the Flash gap is now a dashed arrow labelled
"gap 0.044 (95% CI −0.001 to +0.094)", and the note says the gap is
suggestive rather than established. results/break_even.md wording updated
the same way. README gains a one-line bootstrap caveat.

## Step 16 — error-analysis results received; correction and audit set-up (23 Nov 2026)
Review results (errors/error_review_results.csv, 203/203, committed in
0e3a17a and 1fa50e0 from another session) pulled. Verdicts: model wrong 72,
consumer label wrong 65, two products 49, doesn't fit 17.

**CORRECTION.** The two commit messages call this a blind review; it is not
one throughout. Items 1–20 (21 Nov) were adjudicated by hand. Items 21–203
(23 Nov) were adjudicated with help from Gemini, which is Method B here: a
disclosed conflict of interest. Found from the timing before any unblinding
(about one answer every 10 s regardless of length; median 9.5 s per item;
115 of 203 above 500 words/min) and confirmed by the author. Commit messages
left as pushed; corrected in notes/decisions.md and here.

Not unblinded. Audit drawn instead: src/14_audit_sample.py, 45 of the 183
Gemini-assisted items at random (seed 20261123, key not opened) →
errors/audit/audit_sample.csv and errors/audit/audit_page.html (copy in the
main folder's "Error review/"). Next: hand review of the 45, then agreement
and bias check, then unblinding and Section 5.

Also: the main folder's working tree had all 34 tracked results/ files
deleted (uncommitted) on 23 Nov; restored from git by the author
(`git restore results/`).

## Step 17 — error analysis unblinded; Section 5 written (24 Nov 2026)
Human audit (45 items, committed 6c3b868 from another session) re-checked
here: agreement 37/45 (82.2%), recomputed independently; Cohen's kappa 0.74.
Unblinded only after the corrections (e8d4307) and the audit were committed.
`src/15_error_analysis.py` → results/error_analysis.{csv,md}:
- All 203: model wrong 35.5%, consumer wrong 32.0%, two products 24.1%,
  doesn't fit 8.4%.
- Classifier-sourced (60): model wrong 23.3%, consumer wrong 40.0%.
  LLM-sourced (161 unique): model wrong 37.3%, consumer wrong 30.4%.
  Flash (90): 26.7% / 40.0%. Flash-Lite (90): 43.3% / 27.8%.
- Self-favouring check on the 37 LLM-sourced audited items: "model was
  wrong" 16 Gemini-assisted vs 13 hand — no self-favouring pattern.
- Adjusted accuracy (consumer-wrong share applied to all disagreements; upper
  bound adds two products): Method A 0.921–0.958, Flash 0.899–0.942,
  Flash-Lite 0.827–0.877. Ranking unchanged.
- Sensitivity with the 45 hand verdicts substituted: no share moves more
  than 3.4 points; no conclusion changes.
Report Section 5 replaces the placeholder (design as it actually happened,
audit, counts, by-method table, examples from human-checked items only,
doesn't-fit departure, accuracy estimate, trust in the consumer label);
Limitations updated (model-assisted adjudication replaces "single rater").
