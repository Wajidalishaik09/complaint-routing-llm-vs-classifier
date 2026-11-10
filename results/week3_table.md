# Week 3 — both methods' test scores

Same sealed test set for every row: 2,000 complaints drawn at random
(sha256 d3181cb6…). Method B was run once with the frozen prompt v2
(sha256 1bf48dfa8c2a…) on 10 Nov 2026, temperature 0. Macro-F1 is the
unweighted mean of the 11 per-category F1 scores. Costs and timings are
week 4. Source: src/06_week3_table.py.

| Method | Labelled examples | Runs | Accuracy | Macro-F1 | Invalid answers |
|---|---|---|---|---|---|
| Majority baseline (always "Debt collection") | 0 | - | 0.3180 | — | — |
| Method A: TF-IDF + logistic regression | 100 | mean of 3 | 0.5757 | 0.3745 | — |
| Method A: TF-IDF + logistic regression | 500 | mean of 3 | 0.7032 | 0.5227 | — |
| Method A: TF-IDF + logistic regression | 2,000 | mean of 3 | 0.7618 | 0.6256 | — |
| Method A: TF-IDF + logistic regression | 10,000 | 1 | 0.8085 | 0.7405 | — |
| Method A: TF-IDF + logistic regression | 50,000 | 1 | 0.8370 | 0.7809 | — |
| Method B: gemini-3.5-flash-lite (no training, prompt v2) | 0 | 1 | 0.8275 | 0.7532 | 0 |
| Method B: gemini-3.8-flash (no training, prompt v2) | 0 | 1 | 0.8425 | 0.7659 | 0 |
