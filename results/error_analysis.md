# Error analysis: verdicts by method (unblinded)

Source: src/15_error_analysis.py. 203 queue items: items 1–20 adjudicated by hand
(21 Nov 2026), items 21–203 adjudicated with help from Gemini (23 Nov 2026), which is
Method B in this project (see notes/decisions.md, 23 Nov). 45 of the Gemini-assisted
items were re-adjudicated by hand as an audit (results/error_analysis_audit.md).
An item whose label came from two methods counts once for each. Intervals are
95% Wilson intervals.

Mode: 20 hand, 183 Gemini-assisted.

## Shares by source (verdicts as recorded)

| Group | n | Model was wrong | Consumer's label was wrong | Genuinely two products | Doesn't fit (insufficient information) |
|---|---|---|---|---|---|
| All 203 items | 203 | 72 (35.5%; 29.2%–42.3%) | 65 (32.0%; 26.0%–38.7%) | 49 (24.1%; 18.8%–30.5%) | 17 (8.4%; 5.3%–13.0%) |
| Classifier-sourced (Method A) | 60 | 14 (23.3%; 14.4%–35.4%) | 24 (40.0%; 28.6%–52.6%) | 17 (28.3%; 18.5%–40.8%) | 5 (8.3%; 3.6%–18.1%) |
| LLM-sourced (Flash or Flash-Lite, unique items) | 161 | 60 (37.3%; 30.2%–45.0%) | 49 (30.4%; 23.9%–37.9%) | 38 (23.6%; 17.7%–30.7%) | 14 (8.7%; 5.3%–14.1%) |
| Flash | 90 | 24 (26.7%; 18.6%–36.6%) | 36 (40.0%; 30.5%–50.3%) | 23 (25.6%; 17.7%–35.4%) | 7 (7.8%; 3.8%–15.2%) |
| Flash-Lite | 90 | 39 (43.3%; 33.6%–53.6%) | 25 (27.8%; 19.6%–37.8%) | 19 (21.1%; 14.0%–30.6%) | 7 (7.8%; 3.8%–15.2%) |

## Sensitivity: the 45 audited items replaced by the hand verdicts

| Group | n | Model was wrong | Consumer's label was wrong | Genuinely two products | Doesn't fit (insufficient information) |
|---|---|---|---|---|---|
| All 203 items | 203 | 68 (33.5%) | 64 (31.5%) | 54 (26.6%) | 17 (8.4%) |
| Classifier-sourced (Method A) | 60 | 13 (21.7%) | 23 (38.3%) | 19 (31.7%) | 5 (8.3%) |
| LLM-sourced (Flash or Flash-Lite, unique items) | 161 | 57 (35.4%) | 49 (30.4%) | 41 (25.5%) | 14 (8.7%) |
| Flash | 90 | 21 (23.3%) | 37 (41.1%) | 25 (27.8%) | 7 (7.8%) |
| Flash-Lite | 90 | 39 (43.3%) | 24 (26.7%) | 20 (22.2%) | 7 (7.8%) |

## How far measured accuracy may understate each method

Share of the method's sampled disagreements judged "consumer's label was wrong" (low)
or that plus "genuinely two products" (high), applied to all its test disagreements.

| Method | Measured accuracy | Test disagreements | Sampled | Consumer wrong | Two products | Adjusted accuracy (low – high) |
|---|---|---|---|---|---|---|
| Method A (100,000) | 0.8685 | 263 | 60 | 40.0% | 28.3% | 0.921 – 0.958 |
| Flash | 0.8315 | 337 | 90 | 40.0% | 25.6% | 0.899 – 0.942 |
| Flash-Lite | 0.7600 | 479 | 90 | 27.8% | 21.1% | 0.827 – 0.877 |

## Audit, unblinded

Agreement 37/45 (82.2%); Cohen's kappa 0.74.

"Model was wrong" chosen, Gemini-assisted vs hand, on the same audited items:

| Audited items | n | Gemini-assisted | Hand |
|---|---|---|---|
| All | 45 | 19 | 15 |
| LLM-sourced | 37 | 16 | 13 |
| Classifier-sourced | 10 | 3 | 2 |
