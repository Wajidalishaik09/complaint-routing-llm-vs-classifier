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

Change for v2: proposed and approved 10 Nov 2026 (see v2 below).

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

---

# Rebuild on Sep 2023 – Aug 2026 (from 16 Nov 2026)

The data window changed (notes/decisions.md, 14 Nov 2026), so a new dev set
(200) and test set (2,000) were drawn and sealed in commit e2397eb. The
six-month prompt files and results are archived in archive_6month/. The user
chose to redesign the prompt on the new dev set.

Same models and settings as before: gemini-3.5-flash-lite (thinking
minimal), gemini-3.8-flash (thinking low), temperature 0, exact-match
validation, every response saved as it arrives.

**Plan and decision rule, fixed BEFORE any run on the new dev set (16 Nov 2026):**
1. Run the existing v2 prompt unchanged on the new dev set, both models.
   This is the starting point.
2. Read the dev errors. If one error pattern clearly dominates, write at most
   ONE revision (v3) that targets it; nothing else is edited.
3. Adopt v3 only if dev macro-F1 rises by at least 0.02 on BOTH models and dev
   accuracy does not fall on either model; otherwise keep v2.
4. Freeze the chosen prompt (git commit) before the single test run.

Caveat recorded in advance: the new dev set holds 143 credit-reporting
complaints and only 1 each of Prepaid card and Debt or credit management, so
dev macro-F1 moves a lot with a single complaint in a small category.

## v2 on the new dev set (200) — 16 Nov 2026
| Model | accuracy | macro-F1 | invalid | errors | mean input tok | mean thinking tok | s/call |
|---|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite | 0.845 | 0.732 | 0 | 0 | 702 | 0.0 | 0.86 |
| gemini-3.8-flash | 0.930 | 0.824 | 0 | 0 | 702 | 63.3 | 2.66 |

Dominant error: **Credit reporting → Debt collection** — 20 of Flash-Lite's 31
errors, 7 of Flash's 14 (21 complaints in total, 6 shared). The reverse error
(Debt collection → Credit reporting) is small: 2 (Lite) and 3 (Flash).

Read all 21. About 16 are plainly credit-report disputes (identity-theft
blocks under FCRA 605B, "remove this from my credit report", bureau
reinvestigation failures, inaccurate late payments or accounts) with no debt
collector involved — the consumer's label is right. About 5 are genuinely
mixed or debatable (debt validation sent to bureaus and the debt holder; an
FDCPA validation letter; a dismissed debt still reported). Cause: v2's
routing rule sends anything mentioning a debt or collection account to Debt
collection. It fixed the six-month dev set (credit reporting 2.5% of dev) but
over-fires here, where credit reporting is 71.5% of dev.

## v3 — 16 Nov 2026 · `prompts/v3.txt` (drafted, not yet run)
One change from v2: the routing-rule paragraph is replaced; nothing else is
edited.

> Routing rule: choose Credit reporting or other personal consumer reports
> when the complaint is mainly about information on a credit report, such as
> disputing inaccurate, unverified or fraudulent accounts, identity theft,
> late payments or inquiries, and asking a credit bureau or the company that
> reported it to correct, verify, block or remove it, even if the disputed
> item is a debt or a collection account. Choose Debt collection when the
> complaint is mainly about a debt collector's actions or demands for
> payment, such as collection calls or letters, threats, or disputing with
> the collector that the debt is owed.

Decision rule (fixed above, before any new-dev run): adopt v3 only if dev
macro-F1 rises by ≥0.02 on BOTH models with no accuracy drop on either.
Risk to watch: more Debt collection → Credit reporting errors.

### v3 dev results (200) — 16 Nov 2026
| Model | v2 acc | v3 acc | v2 macro-F1 | v3 macro-F1 | change | Credit rep. → Debt coll. (v2 → v3) | Debt coll. → Credit rep. (v2 → v3) |
|---|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite | 0.845 | 0.900 | 0.732 | 0.753 | +0.021 | 20 → 2 | 2 → 12 |
| gemini-3.8-flash | 0.930 | 0.900 | 0.824 | 0.759 | −0.065 | 7 → 2 | 3 → 12 |

Decision rule (fixed before any new-dev run): macro-F1 +0.02 or more on BOTH
models and no accuracy drop on either → **not met** (Flash fell 0.065 in
macro-F1 and 0.030 in accuracy). **v3 rejected; v2 kept.** v2 is already
frozen (commit e5f2d53, sha256 1bf48dfa8c2a…) and is unchanged.

What v3 did: it fixed the credit-reporting → debt-collection error but
over-corrected, sending 12 real debt-collection complaints to credit
reporting on both models. The two products overlap heavily in this data
(a collection that appears on a credit report). Per the plan, no further
versions are tried, to avoid fitting the 200 dev complaints. Evidence for the
week 5 error analysis.

Total API cost of the four new-dev runs at published prices: ≈ $0.41.
