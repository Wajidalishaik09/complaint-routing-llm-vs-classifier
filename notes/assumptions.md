# Assumptions Register
Every number assumed rather than measured. The brief marks on honest cost assumptions — this file is the evidence.

| # | Assumption | Value | Source / how obtained | Date |
|---|---|---|---|---|
| 1 | Analyst hourly wage | **Main $24.01/hour** (Customer Service Representatives, 43-4051); **high case $46.79/hour** (Compliance Officers, 13-1041). Wages only: benefits and overhead not included, so the true cost to a bank is higher | U.S. BLS OEWS May 2025, national estimates for banks and credit unions (NAICS 5220A1), hourly mean wage; data.bls.gov/oes/#/industry/5220A1/2025, read 17 Nov 2026; recorded in notes/evidence/bls_wages_2026-11-17.md | 2026-11-17 |
| 2 | Seconds to label one complaint | **46.0 s (mean)**; 25.9 s (median) as sensitivity | MEASURED: I labelled 50 complaints drawn at random from the training pool (seed 2027), timed by labelling/round2_label_50.html (active time only); results in labelling/round2_timing_results.csv. 38.3 active minutes; median reading speed 192 words/min; 42/50 agree with the consumer's label. 42 of the 50 are credit-reporting complaints, mirroring the pool. An earlier trial of 50 was discarded (many items answered faster than the text can be read) and deleted | 2026-11-17 |
| 3 | LLM input token price | **FINAL — test-run day 10 Nov 2026:** gemini-3.5-flash-lite $0.30/1M; gemini-3.8-flash $0.75/1M (the price in force through 31 Dec 2026; $1.50 from 1 Jan 2027) | aistudio.google.com/docs/pricing (paid tier, Standard), read 10 Nov 2026 — the day both test runs were made; page text recorded in notes/evidence/pricing_2026-11-10.md; manual screenshot still to be added | 2026-11-10 |
| 4 | LLM output token price (thinking tokens billed as output) | **FINAL — test-run day 10 Nov 2026:** gemini-3.5-flash-lite $2.50/1M; gemini-3.8-flash $3.75/1M (through 31 Dec 2026; $7.50 from 1 Jan 2027) | Same page; thinking billing per aistudio.google.com/docs/thinking | 2026-11-10 |
| 5 | Annual complaint volume for amortising labelling cost | TBD | Stated assumption; sensitivity analysis required | |

## API account and spending cap (brief: "Set a spending cap on your API account before the first run")
Recorded 2026-11-10. Provider: Google Gemini API via Google AI Studio, billing account "My Billing Account".

| Item | Value |
|---|---|
| Hard cap | AI Studio prepaid balance ₹1,000 (₹500 + ₹500 by UPI, 10 Nov 2026), auto-reload **Off** — expected to stop API calls when used up (Google states credits pay for Gemini API use "before they run"); not tested |
| Budget alert | ₹1,000/month, all projects and services, credits excluded so it tracks real usage; email alerts at 25/50/90/100% actual and 100% forecasted |
| Credits on the billing account | ₹32,378.20 in total, all unused on 10 Nov 2026 (credits export CSV): GCP Free Credit ₹28,569.00, valid 10 Nov 2026 – 9 Feb 2027, scope "certain usage; see the terms of the promotion"; plus 4 × ₹952.30 Google Developer Program premium credits ($10 each), all of Google Cloud Platform, expiring 9 Aug, 9 Sep, 9 Oct and 9 Nov 2027 |
| Tier | Free tier for the 20-complaint pipeline trial (10 Nov 2026); Paid Tier 1 from 10 Nov 2026 for all later runs |
| Disclosure: cap timing | The brief says to set the spending cap "before the first run". The 20-complaint trial ran on the Free tier before the prepaid cap existed. The Free tier cannot be charged, so no spending was possible; the prepaid balance with auto-reload off (the cap) was in place before every paid run (full dev set, both test runs), since Paid Tier 1 only starts after prepayment. |
| Cost reporting | Report uses published paid-tier prices, not the amount actually paid after credits — the brief asks what a bank would pay |
