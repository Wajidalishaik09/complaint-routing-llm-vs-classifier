# Prompt Version History (Method B)
Every version, its dev-set score, and what changed. Dev set ONLY — never the test set.

Models (same provider, Google Gemini API): `gemini-3.5-flash-lite` (inexpensive,
thinking_level=minimal) and `gemini-3.8-flash` (more capable, thinking_level=low —
the lowest level each model allows). temperature=0. Script: `src/05_method_b.py`.

## v1 — 2026-11-10 · `prompts/v1.txt` (sha256 prefix bf9368e3c7af)
System instruction: role, the 11 product names exactly as in the data
(alphabetical), a one-line description of each (author-written), a note that
"XXXX" marks removed personal details, and an instruction to reply with
exactly one category name and nothing else. The complaint is sent as the user
message: `Complaint:\n<narrative>`.

### Pipeline trial — first 20 dev complaints (brief: test on 20 before 2,000)
Purpose: check the pipeline end to end and measure real token counts.
20 complaints is too few to judge accuracy; not used for prompt decisions.

| Model | accuracy | macro-F1 (6 categories present) | invalid | mean input tok | mean output tok | mean thinking tok |
|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite | 0.90 | 0.88 | 0 | 782 | 4.7 | 0.0 |
| gemini-3.8-flash | 0.85 | 0.83 | 0 | 782 | 5.0 | 59.5 |

Run notes: AI Studio project still on the Free tier on 10 Nov 2026.
gemini-3.8-flash returned 503 "high demand" and 504 "deadline exceeded" on some
calls; the script now retries 429/500/503/504 and timeouts, with a 120 s limit
per call. The two 504 failures were re-run and are logged as errors in the JSONL.

Errors observed (20-complaint trial):
- Debt collection -> Credit reporting (both models; the dual-product case seen in Method A)
- Checking or savings <-> Credit card (one each)

### Full dev set (200) — 2026-11-10, Paid Tier 1 (first 20 from the Free-tier trial reused)
| Model | accuracy | macro-F1 (11 categories) | invalid | mean input tok | mean output tok | mean thinking tok | mean s/call |
|---|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite | 0.760 | 0.625 | 0 | 711 | 4.3 | 0.0 | 0.97 |
| gemini-3.8-flash | 0.770 | 0.640 | 0 | 711 | 4.3 | 88.9 | 2.80 |

The two models give the same answer on 90.5% of dev complaints.

Errors observed:
- The dominant error for both models is Debt collection -> Credit reporting
  (16 of 48 errors for Flash-Lite, 17 of 46 for Flash). Credit reporting is
  predicted 26 times (Flash-Lite) and 29 times (Flash) but is the consumer's label only 5 times
  (precision 0.17-0.19, recall 1.00).
- Reading 4 of the 17 Flash cases: complaints about a collection account shown
  on a credit report ("formally dispute the collection account… reported on
  both… credit bureaus"), an FCRA-framed letter labelled Debt collection, one
  with no usable content ("I sent a letter… please review it"), and one that
  reads as credit reporting ("inquiries that are not mine on my report") but
  is labelled Debt collection. Some of these are genuine two-product cases or
  consumer label choices — evidence for the Week 5 error analysis.
- Smaller: Credit card <-> Checking or savings, Checking -> Money transfer.
- Debt or credit management and Prepaid card have 1 dev complaint each, so
  their F1 on dev is 0 or 1 and carries no information.

Change for v2: proposed, awaiting approval (see logbook / chat 10 Nov 2026).

## v2 — 2026-11-10 · `prompts/v2.txt`
One change from v1 (nothing else edited): a routing rule for the dominant dev
error, added before the "XXXX" note:

> Routing rule: if the complaint is about a debt collector or a collection
> account, including disputing a collection that appears on a credit report,
> choose Debt collection. Choose Credit reporting or other personal consumer
> reports only when the complaint is mainly about errors or disputes with a
> credit bureau that do not involve a debt collector.

**Decision rule, fixed BEFORE running v2:** adopt v2 only if dev macro-F1
improves by at least 2 points (0.02) on BOTH models and dev accuracy does not
fall on either model; otherwise keep v1. Reason: on 200 complaints one
complaint moves accuracy by 0.5 points, so smaller gains may be noise. At most
one further version; the chosen version is then frozen.

### v2 dev results (200) — 2026-11-10, Paid Tier 1
| Model | v1 acc | v2 acc | v1 macro-F1 | v2 macro-F1 | change | Debt coll. -> Credit rep. errors (v1 -> v2) | true Credit reporting found |
|---|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite | 0.760 | 0.835 | 0.625 | 0.670 | +0.045 | 16 -> 3 | 5/5 -> 5/5 |
| gemini-3.8-flash | 0.770 | 0.845 | 0.640 | 0.682 | +0.043 | 17 -> 6 | 5/5 -> 5/5 |

Decision rule (fixed before the run): macro-F1 +0.02 or more on both models and
no accuracy drop → **met on both models. v2 adopted.** The rule did not cost
any true Credit reporting complaints (still 5/5 found by both models).
v2 adds ~63 input tokens per complaint (711 -> 774). Dev cost of all runs to
date at 10 Nov 2026 prices: $0.46 (≈ ₹44 at ₹95.23/$ from the credits export).

Remaining dev errors (v2): Credit card <-> Checking or savings, Checking ->
Money transfer, and residual Debt collection -> Credit reporting.
