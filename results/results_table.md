# Results — four measures for every method

Same sealed test set for every row: 2,000 complaints drawn at random
(sha256 0f5fe312…, Sep 2023 – Aug 2026). Method B was run once with the
frozen prompt v2 (sha256 1bf48dfa8c2a…), temperature 0, on 16 Nov 2026.
Macro-F1 is the unweighted mean of the 11 per-category F1 scores.

Cost: LLM rows = recorded tokens × published prices on 16 Nov 2026
(Flash-Lite $0.30 in / $2.50 out per 1M tokens; Flash $0.75 / $3.75;
thinking billed as output). Method A computing cost is close to zero;
its cell shows the one-off cost of labelling that many training
complaints: labels × 46.0 s (mean of 50 timed complaints) ×
wage ÷ 3,600, at $24.01/hour (main) and $46.79/hour (high), BLS OEWS
May 2025 for banks. Three significant figures: the timing rests on 50
complaints. Break-evens: results/break_even.md.
Time: Method A = prediction time on the test set; Method B = mean API
call time with one call at a time (retry waits excluded). Method A's
one-off training time is in results/method_a_raw.csv.
Source: src/06_results_table.py.

| Method | Labelled examples | Runs | Accuracy | Macro-F1 | Invalid | Cost per 1,000 (USD) | Seconds per 1,000 |
|---|---|---|---|---|---|---|---|
| Majority baseline (always "Credit reporting or other personal consumer reports") | 0 | - | 0.7185 | — | — | — | — |
| Method A: TF-IDF + logistic regression | 100 | mean of 3 | 0.7543 | 0.2099 | — | ≈0 running + one-off labelling ≈$30.7 ($59.8 at high wage) | 0.06 |
| Method A: TF-IDF + logistic regression | 500 | mean of 3 | 0.8180 | 0.3719 | — | ≈0 running + one-off labelling ≈$153 ($299 at high wage) | 0.07 |
| Method A: TF-IDF + logistic regression | 2,000 | mean of 3 | 0.8370 | 0.5011 | — | ≈0 running + one-off labelling ≈$614 ($1,200 at high wage) | 0.08 |
| Method A: TF-IDF + logistic regression | 10,000 | 1 | 0.8650 | 0.6577 | — | ≈0 running + one-off labelling ≈$3,070 ($5,980 at high wage) | 0.08 |
| Method A: TF-IDF + logistic regression | 20,000 | 1 | 0.8635 | 0.6610 | — | ≈0 running + one-off labelling ≈$6,140 ($12,000 at high wage) | 0.09 |
| Method A: TF-IDF + logistic regression | 30,000 | 1 | 0.8665 | 0.6899 | — | ≈0 running + one-off labelling ≈$9,200 ($17,900 at high wage) | 0.10 |
| Method A: TF-IDF + logistic regression | 50,000 | 1 | 0.8690 | 0.6913 | — | ≈0 running + one-off labelling ≈$15,300 ($29,900 at high wage) | 0.10 |
| Method A: TF-IDF + logistic regression | 100,000 | 1 | 0.8685 | 0.6976 | — | ≈0 running + one-off labelling ≈$30,700 ($59,800 at high wage) | 0.09 |
| Method B: gemini-3.5-flash-lite (no training, prompt v2) | 0 | 1 | 0.7600 | 0.6682 | 1 | 0.2280 | 857 |
| Method B: gemini-3.8-flash (no training, prompt v2) | 0 | 1 | 0.8315 | 0.7417 | 0 | 0.9101 | 2,858 |

## Confusion matrices (rows = consumer's label, columns = prediction)

Full matrices: results/method_a_confusion.csv,
results/method_b_confusion_<model>.csv, figure results/confusion_matrices.png.

Five largest confusions per method:

**Method A (n=100,000)**

- 75 × Credit reporting or other personal consumer reports → Debt collection
- 41 × Credit reporting or other personal consumer reports → Credit card
- 19 × Debt collection → Credit reporting or other personal consumer reports
- 18 × Credit reporting or other personal consumer reports → Vehicle loan or lease
- 11 × Money transfer, virtual currency, or money service → Checking or savings account

**Method B: gemini-3.5-flash-lite**

- 250 × Credit reporting or other personal consumer reports → Debt collection
- 45 × Debt collection → Credit reporting or other personal consumer reports
- 42 × Credit reporting or other personal consumer reports → Credit card
- 22 × Credit reporting or other personal consumer reports → Vehicle loan or lease
- 12 × Credit card → Credit reporting or other personal consumer reports

**Method B: gemini-3.8-flash**

- 161 × Credit reporting or other personal consumer reports → Debt collection
- 53 × Debt collection → Credit reporting or other personal consumer reports
- 19 × Credit reporting or other personal consumer reports → Credit card
- 18 × Credit card → Credit reporting or other personal consumer reports
- 10 × Money transfer, virtual currency, or money service → Checking or savings account
