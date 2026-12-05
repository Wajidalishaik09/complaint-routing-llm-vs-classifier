# Complaint Routing: LLM vs. Classical Classifier

**Draft report.** Shaik Wajid Ali (AM25DXB013), MAIB, SP Jain School of Global Management. Supervisor: Dr. Debashis Guha. Draft of 24 November 2026.

Figures are rounded to three significant figures; counts of complaints are exact. Every figure is taken from a file in `results/` or `notes/`; the source of each table is listed at the end.

---

## 1. Question

A bank's complaints team has to send each written complaint to the product team that handles it. This project tests two ways of doing that automatically:

- **Method A**, a cheap classifier (TF-IDF word features with logistic regression) trained on past complaints that someone has already labelled.
- **Method B**, a large language model (LLM) given the list of categories and no training examples.

The brief asks three questions, all on the same set of complaints:

1. How accurate is each approach?
2. What does each cost per 1,000 complaints, once the cost of labelling training data is included?
3. How many labelled examples does the cheap classifier need before it matches the LLM?

The third question supplies the bank's decision rule. This report answers all three, and audits the consumer labels themselves (Section 5).

**What this project adds.** The learning-curve method, the framing of annotation as a cost to be weighed against model price, and auditing the labels that a benchmark treats as truth all have precedents elsewhere. What we did not find in the comparable work we reviewed is the combination applied to the CFPB complaint data: a break-even analysis between a trained classifier and an LLM in which the classifier's cost includes measured labelling time. That is the claim made here, and no more.

---

## 2. Data

### 2.1 Source and filtering

The data is the CFPB Consumer Complaint Database narratives archive. Following the brief, only complaints received after August 2023 are kept, because the CFPB changed its product categories then, and only complaints with a published narrative.

The final window is **September 2023 to August 2026**: 17 export files, 13,495,502 complaints, of which **2,323,440** carry a narrative. De-duplicating on Complaint ID removed none. Dates run from 1 September 2023 to 11 August 2026, and there are 11 product categories. Narratives have a median length of 114 words, a 90th percentile of 357 and a maximum of 6,617.

This is the third data window the project used. Each change is recorded with its reason in `notes/decisions.md`:

1. **3 November:** ten exports, July 2025 – August 2026 (648,257 complaints).
2. **5 November:** the six exports March – August 2026 (87,043), the range the brief names as its example. Two files alone yield 10,003 complaints, too few for the brief's own 50,000-example training draw.
3. **14 November:** September 2023 – August 2026. Dr. Guha judged six months insufficient and asked for about six years; the brief's after-August-2023 rule allows about three, since earlier data uses the old categories.

The six-month analysis was completed before the change. It is kept and reported alongside the main results (Section 4.7), not discarded.

### 2.2 Four findings about the data

**Finding 1: one export writes dates differently.** Sixteen files use ISO dates (2026-03-09); the August 2026 export uses DD/MM/YYYY. Parsing with one assumed format raises no error but silently turns the mismatched dates into nulls, dropping the month. The filter detects the format per file.

**Finding 2: duplicate files would have caused leakage.** The first unzip ran twice, producing a second copy of every file. Loaded as-is, every complaint would have appeared twice, and the same complaint could have landed in both the training pool and the test set: leakage that would silently inflate every score. The copies were deleted, and the filter also de-duplicates on Complaint ID.

**Finding 3: narrative publication wound down before it stopped.** The share of complaints carrying a published narrative held between 24% and 34% through August 2025, then collapsed. The CFPB ended narrative publication on 14 August 2026.

| Export | Complaints | With narrative | Share |
|---|---|---|---|
| Sep 2023 – Mar 2024 | 945,532 | 318,804 | 33.7% |
| Apr – Jul 2024 | 839,903 | 276,332 | 32.9% |
| Aug – Oct 2024 | 824,514 | 229,944 | 27.9% |
| Nov – Dec 2024 | 591,058 | 154,916 | 26.2% |
| Jan – Feb 2025 | 811,019 | 265,405 | 32.7% |
| Mar – Apr 2025 | 803,073 | 210,147 | 26.2% |
| May – Jun 2025 | 827,343 | 219,632 | 26.5% |
| Jul – Aug 2025 | 968,761 | 234,404 | 24.2% |
| Sep – Oct 2025 | 1,023,636 | 157,821 | 15.4% |
| Nov – Dec 2025 | 1,009,132 | 134,641 | 13.3% |
| Jan – Feb 2026 | 1,038,383 | 34,351 | 3.31% |
| Mar 2026 | 614,945 | 21,640 | 3.52% |
| Apr 2026 | 618,293 | 21,052 | 3.40% |
| May 2026 | 619,940 | 17,528 | 2.83% |
| Jun 2026 | 620,794 | 16,820 | 2.71% |
| Jul 2026 | 672,036 | 10,002 | 1.49% |
| Aug 2026 | 667,140 | 1 | 0.0001% |

Within July 2026 the daily count fell from about 800 in the first week to 2 by the 10th, and August holds one published narrative in 667,140 complaints. Two consequences follow. The data is weighted towards 2023–2025. And because the export files differ in size and in narrative share, which months are included changes the data, which leads to the fourth finding.

**Finding 4: the category mix depends on the window chosen.** This is the most consequential property of the data. The same archive, filtered by the same code, gives very different problems depending on which exports are used:

| Window | Complaints | Credit reporting | Debt collection | Majority-class accuracy |
|---|---|---|---|---|
| Mar – Aug 2026 (6 exports) | 87,043 | 4.10% | 32.7% (largest) | 0.318 (always "Debt collection") |
| Jul 2025 – Aug 2026 (10 exports) | 648,257 | 61.9% | 14.0% | 0.619 |
| **Sep 2023 – Aug 2026 (17 exports)** | **2,323,440** | **71.7%** | **9.59%** | **0.719** |

In the six-month window credit reporting is a small category and debt collection the largest. In the three-year window credit reporting is almost three-quarters of all complaints. The brief's statement that credit reporting makes up a large share is true of the long window and false of the short one.

This matters beyond description. It changes what accuracy means: reading nothing and always answering "Credit reporting" scores 0.719 on the three-year test set, while always answering "Debt collection" scores 0.318 on the six-month one. It changes the error profile: every method's largest three-year error is the credit reporting / debt collection boundary (Section 4.5), which barely matters when credit reporting is 4% of complaints. And it makes published CFPB benchmarks hard to compare unless they state their window. In the long window the minority categories are thin:

| Category (Sep 2023 – Aug 2026) | Complaints | Share |
|---|---|---|
| Credit reporting or other personal consumer reports | 1,665,304 | 71.7% |
| Debt collection | 222,885 | 9.59% |
| Checking or savings account | 110,963 | 4.78% |
| Credit card | 109,519 | 4.71% |
| Money transfer, virtual currency, or money service | 87,880 | 3.78% |
| Mortgage | 38,031 | 1.64% |
| Vehicle loan or lease | 27,387 | 1.18% |
| Student loan | 26,804 | 1.15% |
| Payday loan, title loan, personal loan, or advance loan | 18,797 | 0.81% |
| Prepaid card | 10,286 | 0.44% |
| Debt or credit management | 5,584 | 0.24% |

### 2.3 Test, development and training sets

The test set is **2,000 complaints drawn at random** (seed 42), and the development set is 200 drawn the same way. The remaining 2,321,240 form the training pool. The three sets do not overlap and together equal the filtered data. Their SHA-256 checksums were committed before any model was scored (test `0f5fe312…`).

Two groups of complaints were kept out of test and dev and placed in the pool: the 200 six-month dev complaints, which had been used to design the prompt, and 11 example complaints read while describing the data. Scoring either would have let information from development leak into the test result.

On 3 November the test set was drawn stratified on product, which reduces noise in small categories. The brief says "drawn at random" and the deviation had not been agreed, so on 5 November it was redrawn at random; the stratified version is archived. The cost of following the brief shows in the test counts:

| Category | Test complaints |
|---|---|
| Credit reporting | 1,437 |
| Debt collection | 183 |
| Checking or savings account | 101 |
| Credit card | 92 |
| Money transfer | 70 |
| Mortgage | 31 |
| Student loan | 25 |
| Vehicle loan or lease | 25 |
| Payday / personal loan | 18 |
| Prepaid card | 11 |
| Debt or credit management | 7 |

**Only 6 of the 11 categories have at least 30 test complaints, and the smallest has 7.** In Debt or credit management, one complaint flipping moves that category's F1 by about 14 points and the overall macro-F1 by about 1.3. Per-category results are therefore always shown next to their test counts.

---

## 3. Methods

### 3.1 Measures

Four measures are reported for every method on the same 2,000 test complaints: accuracy, macro-F1, cost per 1,000 complaints and time per 1,000 complaints. Each method also gets a confusion matrix.

**Macro-F1 is the primary measure**, with accuracy alongside it. Macro-F1 is the unweighted mean of the 11 per-category F1 scores. With credit reporting at 71.7% of the test set, accuracy is dominated by one category. Macro-F1 gives a rare category the same weight as a common one, which is the question the brief's decision rule turns on ("for new or rare categories, use the LLM").

Because five categories are thin, a secondary macro-F1 over the six categories with at least 30 test complaints is also reported. Which of the two is the headline is a question for the supervisor.

### 3.2 Method A: TF-IDF and logistic regression

Each narrative becomes TF-IDF features (word unigrams and bigrams, minimum document frequency 2, sublinear term frequency, at most 200,000 features), and a logistic regression with balanced class weights is fitted on them.

Training sizes were the brief's five (100, 500, 2,000, 10,000 and 50,000), plus 20,000, 30,000 and 100,000. The extra sizes were added on 14 November to locate a break-even between 10,000 and 50,000 and to see whether the curve flattens. Every training sample is drawn at random from the pool. At the three smallest sizes the draw is repeated three times and the results averaged, as the brief asks; larger sizes use one draw.

Method A's confusion matrix and per-category scores come from the largest size, 100,000, fixed in advance. Choosing the best-scoring run would have been a small look at the test set. Computing cost is close to zero, and time is the prediction time on the test set.

The redaction marks `XXXX` are kept in the text, as published.

### 3.3 Method B: LLM with no training

Two models from one provider (Google Gemini API), as the brief requires one inexpensive and one more capable:

- `gemini-3.5-flash-lite`, the inexpensive model, at its minimal thinking level
- `gemini-3.8-flash`, the more capable model, at its low thinking level

Both run at temperature 0. The lowest thinking level each model allows was used, because thinking tokens are billed as output and the task is single-label routing.

Rejected alternatives: gemini-4-argon (estimated cost above the prepaid cap; price due to double on 1 December 2026), the deprecated 2.5-generation models (re-routed from 1 December 2026, breaking reproducibility) and 3.1 Flash-Lite (thinking settings undocumented).

The prompt lists the 11 categories, each with a one-line description, and asks for the category name only. Every answer is checked for an exact match after stripping surrounding whitespace. Anything else is counted as invalid and scored as wrong, never corrected. Every response is saved to a file as it arrives, so an interrupted run resumes without repeating calls.

**Prompt design, on development data only.**

- **v1 and v2, six-month dev set.** v2 added one routing rule for the dominant dev error (debt collection vs. credit reporting). A rule for adopting a revision was written down before v2 was run: macro-F1 up by at least 0.02 on both models and no accuracy drop on either. v2 met it (Flash-Lite +0.045, Flash +0.043) and was frozen on 10 November.
- **New window.** After the window changed, v2 was run unchanged on the new dev set. Its main error had reversed: credit reporting was now sent to debt collection, because the rule written for a dev set where credit reporting was 2.5% over-fired where it is 71.5%.
- **v3 rejected.** One revision, v3, was tried under the same pre-written rule. It raised Flash-Lite's dev macro-F1 by 0.021 but lowered Flash's by 0.065 and its accuracy by 0.030, so **v3 was rejected and v2 kept**.
- **Freeze and test run.** The frozen v2 (SHA-256 `1bf48dfa8c2a…`) was run once on the test set on 16–17 November. No version was tried after that, to avoid fitting the 200 dev complaints.

**Spending cap and the interrupted run.**

The 20-complaint pipeline trial ran on the provider's free tier, which cannot be charged, before the prepaid cap existed; every paid run came after the cap (a prepaid balance with auto-reload off). The Flash test run stopped at 1,961 answers when the account hit its monthly spending cap; five failed calls were kept as error rows. After the cap was raised, the same command resumed the next day and sent only the 39 missing complaints with identical settings. No complaint was scored twice and nothing was changed after seeing results.

**Cost and time.**

- **Cost per 1,000 complaints:** recorded input tokens × input price, plus recorded output and thinking tokens × output price, at the provider's published prices on the run day (16 November 2026):

  | Model | Input, per 1M tokens | Output, per 1M tokens |
  |---|---|---|
  | Flash-Lite | $0.30 | $2.50 |
  | Flash | $0.75 | $3.75 |

  The report uses published prices, not the amount actually paid after promotional credits, because the question is what a bank would pay.
- **Time per 1,000 complaints:** mean API call time with one call at a time × 1,000. Wall-clock time is not used, because it includes retry waits and the spending-cap pause, which measure the account, not the method.

### 3.4 Labelling cost for Method A

Following the brief, labelling cost = seconds per complaint × analyst hourly wage ÷ 3,600.

**Seconds per complaint** were measured by timing the author labelling 50 complaints drawn at random from the training pool (seed 2027, none from test or dev). The timer page counted only active time and hid the consumer's label.

| Measure | Value |
|---|---|
| Mean | **46.0 s** |
| Median | 25.9 s |
| Total active time | 38.3 min |
| Median reading speed | 192 words per minute |
| Agreement with the consumer's label | 42 of 50 |

The mean is used, because labelling cost is a total over every complaint and the long ones are part of what a bank pays for; the median is reported as a sensitivity. An earlier trial of 50 was discarded and deleted, because 22 of its 50 answers came faster than 500 words per minute, too fast to be reading. The second sample excluded the first trial's complaints. Of the 50, 42 are credit-reporting complaints, mirroring the training pool.

**Wage:**

| Case | Source occupation | Mean hourly wage |
|---|---|---|
| Main | Customer Service Representatives | **$24.01** |
| High | Compliance Officers | **$46.79** |

The source is the U.S. Bureau of Labor Statistics OEWS hourly mean wage for May 2025, banks and credit unions (NAICS 5220A1). Routing a complaint is front-line triage work, done by the largest such group in banks; complaint handling sometimes sits in compliance, which gives the high case. The figures are wages only, so the true cost to a bank, including benefits and overhead, is higher. This is stated rather than adjusted, because a markup would need its own source.

This gives labelling costs per 1,000 labels of:

| Time used | $24.01 wage | $46.79 wage |
|---|---|---|
| Mean, 46.0 s | **$307** | $598 |
| Median, 25.9 s | $173 | — |

### 3.5 Break-even

**Definition.** The break-even size for each LLM and each measure is the first measured training size at which Method A reaches the LLM's score and stays at or above it at every larger size.

**Reporting.**
- **Measured bracket.** This is the answer: the last size below the LLM and the first size at or above it.
- **Interpolated estimate.** A log-linear interpolation between the two bracketing sizes, labelled as interpolated.
- **When it is not quoted.** If the LLM's score sits closer to the lower size's mean than half the spread of that size's three draws, the crossing is inside the noise and no interpolated figure is given.
- **When a crossing is marginal.** If any draw at the upper size falls below the LLM, the crossing is reported as "around" that size rather than "by" it.

**Converting to money.** Each break-even is converted with: labelling cost of N labels ÷ the LLM's cost per 1,000 × 1,000. That is the number of complaints the same money would route through that LLM.

---

## 4. Results

### 4.1 The four measures

| Method | Labelled examples | Accuracy | Macro-F1 | Invalid | Cost per 1,000 | Seconds per 1,000 |
|---|---|---|---|---|---|---|
| Majority class ("Credit reporting") | 0 | 0.719 | — | — | — | — |
| Method A | 100 (mean of 3) | 0.754 | 0.210 | — | ≈ $0 + $30.7 labelling | 0.06 |
| Method A | 500 (mean of 3) | 0.818 | 0.372 | — | ≈ $0 + $153 labelling | 0.07 |
| Method A | 2,000 (mean of 3) | 0.837 | 0.501 | — | ≈ $0 + $614 labelling | 0.08 |
| Method A | 10,000 | 0.865 | 0.658 | — | ≈ $0 + $3,070 labelling | 0.08 |
| Method A | 20,000 | 0.864 | 0.661 | — | ≈ $0 + $6,140 labelling | 0.09 |
| Method A | 30,000 | 0.867 | 0.690 | — | ≈ $0 + $9,200 labelling | 0.10 |
| Method A | 50,000 | 0.869 | 0.691 | — | ≈ $0 + $15,300 labelling | 0.10 |
| Method A | 100,000 | 0.869 | 0.698 | — | ≈ $0 + $30,700 labelling | 0.09 |
| gemini-3.5-flash-lite | 0 | 0.760 | 0.668 | 1 | $0.228 | 857 |
| gemini-3.8-flash | 0 | 0.832 | 0.742 | 0 | $0.910 | 2,860 |

Labelling cost is a one-off at the main wage; high-wage figures are 1.95 times larger. **Method A's curve flattens:** macro-F1 rises from 0.210 at 100 labels to 0.658 at 10,000, then gains only 0.040 over the next 90,000 labels, and 0.0063 from 50,000 to 100,000. Accuracy saturates earlier, at about 0.865 by 10,000; sizes from 10,000 up use one draw, so small differences between them are within draw-to-draw noise. Flash-Lite made one invalid answer ("Debt reporting or other personal consumer reports"), counted as wrong. The two models agree on 88.1% of test complaints.
- **Tokens and speed:** mean input is 715 tokens per complaint for both models. Flash costs four times as much for two reasons: its prices are 2.5 times Flash-Lite's for input and 1.5 times for output, and it also uses about 94 thinking tokens per complaint, which are billed as output. It takes 3.3 times as long per call.

### 4.2 The headline finding: two break-evens pointing opposite ways

**On macro-F1, Method A plateaus at 0.698 and its point estimate stays below Flash's 0.742 at every training size measured.** Flash is ahead in 97.1% of resamples, but the 95% interval marginally includes zero, so the difference is suggestive rather than established (Section 4.3). Method A does pass Flash-Lite (0.668), between 20,000 and 30,000 labels.

**On accuracy, it overtakes both LLMs early:** Flash-Lite just above 100 labels, and Flash around 2,000.

So the answer to the brief's third question depends on which measure the bank cares about. The two break-evens do not differ by degree; they point in opposite directions.

The two halves do not carry equal weight. Method A **at 100,000 labels** held its accuracy lead over both LLMs in every one of 10,000 paired resamples of the test set. Flash's 0.044 macro-F1 lead (95% interval −0.001 to +0.094) is suggestive rather than established: neither "Flash wins" nor "there is no difference" describes it.

| Comparison | Measured bracket | Read as | Interpolated | Labelling cost at upper bracket ($24.01 / $46.79) | Same money routes through that LLM |
|---|---|---|---|---|---|
| Accuracy vs Flash-Lite (0.760) | 100 – 500 | just above 100 | not quoted (inside the draw spread) | $153 / $299 | 673,000 / 1,310,000 |
| Accuracy vs Flash (0.832) | 500 – 2,000 | around 2,000, not "by 2,000" | about 1,340 | $614 / $1,200 | 674,000 / 1,310,000 |
| Macro-F1 vs Flash-Lite (0.668) | 20,000 – 30,000 | 20,000 – 30,000 | about 22,100 | $9,200 / $17,900 | 40.4 million / 78.7 million |
| Macro-F1 vs Flash (0.742) | **no crossing up to 100,000** | not matched (point estimate; gap suggestive, not established) | — | — | — |

- **Accuracy vs Flash-Lite:** all three draws at 100 labels are below Flash-Lite (0.747–0.759) and all three at 500 above. The LLM sits 0.0057 above the mean at 100, less than half the spread of those draws, so no point inside the bracket can be pinned down.
- **Accuracy vs Flash:** the mean at 2,000 (0.837) exceeds Flash, but one of three draws (0.8295) did not. A bank labelling 2,000 complaints can expect to match Flash, not be sure of it.
- **Macro-F1 vs Flash-Lite:** labelling 30,000 complaints costs about $9,200, the same money that would route about 40 million complaints through Flash-Lite.
- **Macro-F1 vs Flash:** the curve has flattened. Doubling the labels from 50,000 to 100,000 adds 0.0063, and the point estimate sits 0.044 below Flash, so more labels of the same kind are not closing the measured gap. The gap itself is suggestive rather than established (Section 4.3).
- The near-equal 673,000 and 674,000 are a coincidence: Flash costs 3.99 times Flash-Lite per complaint and its bracket ends at four times the labels.

**The decision rule.** In the form the memo will carry:

> Label about 2,000 complaints and use the classifier. At that size it matches the stronger LLM on accuracy (0.837 against 0.832, mean of three draws — one draw fell just below), and costs essentially nothing to run. The classifier's *established* accuracy lead — ahead in every one of 10,000 resamples — is measured at 100,000 labels (0.869 against 0.832), so labelling beyond 2,000 widens the margin rather than changing the answer. On rare categories the evidence does not separate the two methods, so if rare-category accuracy is critical, run both on your own complaints before committing.

Labelling 2,000 complaints costs about $614 at the main wage ($1,200 at the high wage), the same as routing about 674,000 complaints through Flash. This replaces an earlier draft rule that sent rare categories to the LLM at any volume; the bootstrap does not support that advantage as established.

**Labels per category.** The accuracy break-evens say little about rare categories. A random draw of 500 labels holds on average about 1 complaint from the rarest category, Debt or credit management (0.24% of the pool); a draw of 2,000 holds about 5. At the macro-F1 break-even with Flash-Lite (20,000–30,000 labels), the rarest category has about 48–72 examples, against an average of 1,820–2,730 per category.

![Decision chart: macro-F1 against labelled examples](../results/decision_chart.png)

**Figure 1. Decision chart (macro-F1).** Method A's test macro-F1 against labelled examples on a log scale, with min–max bars for the three draws at the smallest sizes. The two LLMs are horizontal lines, and the top axis gives the one-off labelling cost of each size. The shaded band is the Flash-Lite bracket; the hollow circle is the interpolated estimate. The Flash gap at 100,000 labels is drawn dashed and labelled with its 95% bootstrap interval, because it is suggestive rather than established.

![Companion chart: accuracy against labelled examples](../results/accuracy_chart.png)

**Figure 2. Companion chart (accuracy).** Same layout, with accuracy on the y-axis. The grey dotted line is the majority-class baseline of 0.719. Against it, Flash-Lite's 0.760 is about 4 points better than reading nothing, Flash at 0.832 does real work, and Method A pulls clear of both from about 2,000 labels.

### 4.3 Per-category F1

| Category | Test n | Method A (100,000) | Flash-Lite | Flash |
|---|---|---|---|---|
| Credit reporting | 1,437 | 0.930 | 0.847 | 0.896 |
| Debt collection | 183 | 0.736 | 0.448 | 0.528 |
| Checking or savings account | 101 | 0.804 | 0.768 | 0.838 |
| Credit card | 92 | 0.658 | 0.605 | 0.735 |
| Money transfer | 70 | 0.832 | 0.797 | 0.811 |
| Mortgage | 31 | 0.824 | 0.836 | 0.882 |
| Student loan | 25 | 0.793 | 0.821 | 0.852 |
| Vehicle loan or lease | 25 | 0.588 | 0.528 | 0.712 |
| Payday / personal loan | 18 | 0.550 | 0.667 | 0.722 |
| Prepaid card | 11 | 0.737 | 0.700 | 0.737 |
| Debt or credit management | 7 | 0.222 | 0.333 | 0.444 |
| **Macro-F1, all 11** | | **0.698** | **0.668** | **0.742** |
| **Macro-F1, 6 categories with ≥ 30 test complaints** | | **0.797** | **0.717** | **0.782** |

Flash's macro-F1 advantage comes from the five smallest categories, where it beats Method A in every one except Prepaid card (a tie). Among the six large categories Method A leads in credit reporting, debt collection and money transfer, and **over those six the ranking reverses: Method A 0.797, Flash 0.782.** The LLM's advantage is therefore concentrated in categories measured on 7–25 complaints, where measurement is weakest, which is why the choice of headline measure needs the supervisor's decision.

**Debt collection.** This is the clearest well-measured gap in the table. On 183 test complaints, Method A scores an F1 of 0.736, against 0.528 for Flash and 0.448 for Flash-Lite. The cause is the credit reporting / debt collection boundary (Section 4.5). Both LLMs send many credit-reporting complaints that mention a debt or collection account to Debt collection: 250 for Flash-Lite and 161 for Flash, against 75 for Method A. Each such complaint is a false positive for Debt collection, which drives down its precision and so its F1. The classifier, trained on how consumers actually label these complaints, has learned the boundary as consumers draw it; the LLMs apply their own reading of the category names. Whether the consumers or the LLMs draw it better is a question for the error analysis (Section 5). As measured, it is the largest single gap between the methods in a category with enough complaints to trust.

**Is the gap larger than noise? A paired bootstrap.** The 2,000 test complaints were resampled with replacement 10,000 times (seed 20261118). The same resample is used for all three methods on each iteration, so each difference is paired and the variance from which complaints happen to be in the test set is shared rather than counted twice. If a resample contains no complaint of a category, that category's F1 is undefined and it is left out of that resample's macro average for all three methods. This happened in 9 of 10,000 resamples, always for Debt or credit management (7 test complaints); no category of the 6-category measure was ever empty.

| Measure | Method A (100,000) | Flash | Flash-Lite |
|---|---|---|---|
| Macro-F1, all 11 | 0.698 (0.643 to 0.746) | 0.742 (0.681 to 0.787) | 0.668 (0.613 to 0.713) |
| Macro-F1, 6 categories with ≥ 30 | 0.797 (0.765 to 0.826) | 0.782 (0.752 to 0.809) | 0.717 (0.683 to 0.746) |
| Accuracy | 0.869 (0.853 to 0.883) | 0.832 (0.815 to 0.848) | 0.760 (0.741 to 0.779) |

| Paired difference | Point | 95% interval | Share of resamples in which the first is ahead |
|---|---|---|---|
| Flash − Method A, macro-F1 all 11 | +0.044 | −0.001 to +0.094 | 97.1% |
| Flash − Method A, macro-F1 6 large | −0.015 | −0.042 to +0.012 | 12.9% |
| Flash − Method A, accuracy | −0.037 | −0.054 to −0.021 | 0.0% |
| Method A − Flash-Lite, macro-F1 all 11 | +0.030 | −0.017 to +0.075 | 89.2% |
| Method A − Flash-Lite, macro-F1 6 large | +0.081 | +0.054 to +0.109 | 100.0% |
| Method A − Flash-Lite, accuracy | +0.109 | +0.091 to +0.127 | 100.0% |

What the intervals mean for the headline:

- **Macro-F1 over all 11:** Flash is ahead in 97.1% of resamples, but the 95% interval marginally includes zero, so the difference is suggestive rather than established. The sign flips in 2.9% of resamples, and the interval misses zero by 0.001. Both "Flash wins" and "there is no difference" overstate it.
- **Well-measured categories: no separation either way between Flash and Method A.** On the six large categories, Method A's 0.015 lead also includes zero (Flash ahead in 12.9% of resamples). Over those six, Method A is clearly ahead of Flash-Lite.
- **Accuracy: Method A is ahead of both LLMs.** No resample reverses either ranking.
- **The honest conclusion.** Method A at 100,000 labels is ahead on accuracy and at least level on the well-measured categories. Flash's macro-F1 lead rests on the five categories with 7–25 test complaints, 86 of the 2,000, and is suggestive rather than established.
- **What the intervals do not cover.** They reflect which complaints happen to be in the test set. They do not cover variation from which 100,000 training complaints Method A drew (one draw at that size) or from repeated LLM runs (temperature 0).

### 4.4 Sensitivity of the costs

All cost figures rest on a 46.0-second mean measured over 50 complaints. The band from the median time at the main wage to the mean time at the high wage, **$173–$598 per 1,000 labels**, is a better guide to the real range than any single point. At any point in that band the qualitative result stands:

- Labelling a few thousand complaints costs hundreds of dollars.
- Labelling the 20,000–30,000 needed to match Flash-Lite on macro-F1 costs thousands.
- Both are large against LLM routing costs of $0.228–$0.910 per 1,000 complaints.

### 4.5 Confusion matrices

Full matrices for all three methods are in Figure 3. The largest confusions, from the consumer's label (left) to the prediction (right):

| Method | Largest confusions |
|---|---|
| Method A (100,000) | Credit reporting → Debt collection 75; Credit reporting → Credit card 41; Debt collection → Credit reporting 19; Credit reporting → Vehicle loan 18; Money transfer → Checking 11 |
| Flash-Lite | Credit reporting → Debt collection 250; Debt collection → Credit reporting 45; Credit reporting → Credit card 42; Credit reporting → Vehicle loan 22; Credit card → Credit reporting 12 |
| Flash | Credit reporting → Debt collection 161; Debt collection → Credit reporting 53; Credit reporting → Credit card 19; Credit card → Credit reporting 18; Money transfer → Checking 10 |

The same boundary dominates every method: complaints filed under credit reporting that mention a debt or collection account. For the LLMs it is the largest single source of error (250 for Flash-Lite, 161 for Flash) and the reason their debt-collection F1 is low (0.448 and 0.528). During prompt design this boundary moved with the wording of one routing rule, and about 5 of the 21 dev cases read were genuinely mixed or debatable. Whether the test disagreements are model errors or label errors is the subject of Section 5.

![Confusion matrices](../results/confusion_matrices.png)

**Figure 3.** Confusion matrices on the same 2,000 test complaints (counts; shading is the share of the row).

### 4.6 Cost and speed in operation

**Cost.** Once trained, Method A costs essentially nothing to run and routes 1,000 complaints in under a tenth of a second. Flash-Lite costs $0.228 and takes 857 seconds per 1,000 complaints; Flash costs $0.910 and takes 2,860 seconds, with calls made one at a time.

**Flash's price is due to double.** The prices are those in force on the run day. Flash's input and output prices double from 1 January 2027 ($1.50 and $7.50 per 1M tokens), which would roughly double its cost per 1,000 and halve the equivalent volumes in Section 4.2.

### 4.7 The six-month window, side by side

The completed six-month analysis (March – August 2026, its own sealed test set, same frozen prompt v2) shows how much the window matters. Methods are compared only within a window, never across windows.

| | Six months | Three years |
|---|---|---|
| Majority-class accuracy | 0.318 | 0.719 |
| Method A at 10,000 (accuracy / macro-F1) | 0.809 / 0.741 | 0.865 / 0.658 |
| Method A at 50,000 | 0.837 / 0.781 | 0.869 / 0.691 |
| Flash-Lite | 0.828 / 0.753 | 0.760 / 0.668 |
| Flash | 0.843 / 0.766 | 0.832 / 0.742 |

On six months, Method A's macro-F1 was still rising at 50,000 and had already passed both LLMs (0.781 vs 0.753 and 0.766); on three years it flattens with its point estimate below Flash. The same method, code and prompt give a different break-even on a different window. The main candidate cause is the category mix (Finding 4): with categories weighted equally, the mix decides which are thin, and the long window makes five of them very thin.

---

## 5. Error Analysis

Consumers choose the product category themselves, and sometimes choose wrongly. When a model disagrees with the consumer's label, the model is sometimes the one that is right. This section estimates how often, following the brief: read a random sample of disagreements and place each in one of three groups.

### 5.1 Design, and how the review was actually carried out

**Fixed in advance (17 November, committed before any test complaint was read).**
- **Sample:** 90 Flash, 90 Flash-Lite and 60 Method A (100,000 labels) disagreements, each drawn at random within that method (seed 42; not stratified by error type). Where two methods gave the same wrong label for the same complaint, the pair was shown once: 240 draws became 203 items on 201 complaints.
- **Blind queue:** all 203 items in one random order. Each showed the complaint, the consumer's label and a model's label, never which model.
- **Rubric:** three groups (the model was wrong; the consumer's label was wrong; the complaint genuinely concerns two products), each with a worked example from the development set, plus a "doesn't fit" flag that required a note. If more than 5% of items were flagged, the rubric was to be revised and the items re-reviewed.

**What actually happened.** This is not the review that was planned, and the difference is disclosed in full (`notes/decisions.md`, 23 November):

- **Items 1–20** were adjudicated by hand on 21 November.
- **Items 21–203 (183 items)** were adjudicated on 23 November **with help from Gemini. This is not a pure human blind review.** The timing showed it before any unblinding: about one answer every 10 seconds regardless of complaint length.
- **Conflict of interest.** Gemini is Method B in this project. A Gemini-assisted judgement of whether "the model" or "the consumer" was wrong risks leaning towards readings that favour its own model family. The method key was not opened, so the adjudication was still blind to which method produced each label; the risk is a general lean, not knowledge of the source.
- **Human audit.** A random sample of 45 of the 183 Gemini-assisted items (seed 20261123, drawn without opening the key) was re-adjudicated by hand on 24 November, at a reading pace consistent with careful review (median 54 seconds per item), on a blind page that did not show the earlier verdicts.

**Audit result.**

| Audit measure | Value |
|---|---|
| Agreement, hand vs Gemini-assisted | 37 of 45 (82.2%) |
| Cohen's kappa | 0.74 |
| "Model was wrong", Gemini-assisted vs hand, all 45 | 19 vs 15 |
| "Model was wrong", Gemini-assisted vs hand, 37 LLM-sourced items | 16 vs 13 |

The self-favouring risk would show as Gemini-assisted verdicts choosing "the model was wrong" *less* often than a human. They chose it *more* often, including on the items where the label came from an LLM. That does not support the self-favouring concern, though 45 items cannot rule out other biases. Five of the eight disagreements were items the human judged "genuinely two products" and the Gemini-assisted review assigned to one side, so the Gemini-assisted verdicts appear less willing to call a complaint ambiguous. The main figures below use the verdicts as recorded; Section 5.4 shows that replacing the 45 audited verdicts with the hand verdicts changes no conclusion.

### 5.2 Overall result

| Verdict | Items | Share (95% interval) |
|---|---|---|
| The model was wrong | 72 | 35.5% (29.2–42.3%) |
| The consumer's label was wrong | 65 | 32.0% (26.0–38.7%) |
| Genuinely two products | 49 | 24.1% (18.8–30.5%) |
| Doesn't fit: insufficient information to judge | 17 | 8.4% (5.3–13.0%) |
| **Total** | **203** | |

**"Doesn't fit", a departure from the pre-written rule.** At 8.4%, the flagged share exceeds the 5% trigger set before the review. The rule said to revise the rubric and re-review; instead, "doesn't fit" is reported as a fourth category, *insufficient information to judge*. The notes on these items describe very short or heavily redacted complaints that name neither candidate product, or complaints about something neither label covers (one cites the student-records privacy law FERPA). A revised three-group rubric could not resolve these, because the information is not in the text. The departure is recorded in `notes/decisions.md` (23 November). Fifteen of the 17 fall in the Gemini-assisted range. In the 45-item audit, one item was marked "doesn't fit" by both reviewers, and two others by only one of them.

**Four short examples** (all human-checked: hand-reviewed items, or audit items where the hand and Gemini-assisted verdicts agree):

- *The model was wrong.* "I am formally requesting that this inaccurate account be removed from my credit report…" Consumer: Credit reporting. Model: Debt collection. A request to remove an item from a credit report, with no collector involved.
- *The consumer's label was wrong.* "…I would like these accounts completely removed from all three credit bureaus on my credit report." Consumer: Credit card. Model: Credit reporting.
- *Genuinely two products.* "…accounts on my consumer report that should not be on there. This agency is in violation of 15 USC 1692g…" Consumer: Credit reporting. Model: Debt collection. A credit-report dispute that also invokes the debt-collection validation rule.
- *Insufficient information.* "Could you please take a moment to review and examine the attached documents?" (44 words, no product named). Consumer: Debt collection. Model: Credit reporting.

### 5.3 By method

| Source of the disagreement | n | Model was wrong | Consumer's label was wrong | Two products | Doesn't fit |
|---|---|---|---|---|---|
| Classifier (Method A, 100,000 labels) | 60 | 23.3% (14.4–35.4%) | 40.0% (28.6–52.6%) | 28.3% | 8.3% |
| LLM (Flash or Flash-Lite, unique items) | 161 | 37.3% (30.2–45.0%) | 30.4% (23.9–37.9%) | 23.6% | 8.7% |
| Flash | 90 | 26.7% (18.6–36.6%) | 40.0% (30.5–50.3%) | 25.6% | 7.8% |
| Flash-Lite | 90 | 43.3% (33.6–53.6%) | 27.8% (19.6–37.8%) | 21.1% | 7.8% |

An item whose label came from two methods counts once for each, so each row is over that method's own sampled disagreements.

- **LLM-sourced disagreements skew more towards "the model was wrong" than classifier-sourced ones:** 37.3% against 23.3%. The intervals overlap, so the difference is indicative, not established.
- **That skew comes from Flash-Lite.** Flash-Lite is the model at fault in 43.3% of its disagreements. Flash, at 26.7%, is close to Method A's 23.3%. For both Flash and Method A, the consumer's label is the wrong one in 40% of disagreements.
- **The cheap model fails differently, not just more often.** Flash-Lite's extra errors are mostly real model errors, while a large share of Flash's and Method A's "errors" are disagreements with a label that was itself wrong or debatable.

### 5.4 What this means for the measured accuracy

If a meaningful share of disagreements are consumer errors, measured accuracy understates real accuracy. Applying each method's sampled shares to all its test disagreements gives a range. The lower end counts only "consumer's label was wrong" as correct; the upper end also counts "genuinely two products".

| Method | Measured accuracy | Test disagreements | Adjusted accuracy (range) |
|---|---|---|---|
| Method A (100,000 labels) | 0.869 | 263 | 0.921 – 0.958 |
| Flash | 0.832 | 337 | 0.899 – 0.942 |
| Flash-Lite | 0.760 | 479 | 0.827 – 0.877 |

- **Every method is better than its measured accuracy suggests,** by roughly 5 to 12 points.
- **The ranking does not change.** Method A stays ahead of Flash, and Flash ahead of Flash-Lite, so the accuracy break-evens in Section 4.2 do not move. The ranges for Method A and Flash overlap, so the adjustment does not widen or narrow their gap in any established way.
- **The estimate is rough.** It adjusts only disagreements, and assumes a consumer label the model agreed with is correct. Each share rests on 60–90 sampled items.
- **Sensitivity.** Replacing the 45 audited verdicts with the hand verdicts moves any share by at most 3.4 points: Flash's "model was wrong" falls from 26.7% to 23.3%, and Method A's from 23.3% to 21.7%. No conclusion above changes.

### 5.5 How far to trust the consumer label

The consumer's label is the reference for every score in this report. On this evidence it is a noisy reference:

- Of the disagreements reviewed, about a third were the consumer's error.
- Another quarter concerned two products, where no single label is right.
- So in only about a third of the cases where a model disagreed with the consumer was the model clearly wrong.
- The noise is concentrated on the credit reporting / debt collection boundary, the largest confusion for every method (Section 4.5). Three of the four examples above sit on it.

Three consequences for reading the rest of the report:

1. **Absolute scores are conservative** for every method, by roughly 5–12 points of accuracy.
2. **Comparisons between methods are less affected,** because all methods are scored against the same labels, and the adjustment does not change the ranking.
3. **Macro-F1 and the per-category results inherit the same noise,** and most on the categories where consumers most often choose between two plausible products. The Debt collection gap in Section 4.3 should be read with this in mind: some of the LLMs' "errors" there are complaints whose consumer label is itself debatable.

## 6. Limitations

- **The dataset is closed.** The CFPB stopped publishing narratives on 14 August 2026, and publication had already fallen to under 4% of complaints from January 2026. The results cannot be refreshed with newer complaints, and the latest months are thinly represented.
- **US data and US wages, applied to a bank outside the US.** The complaints, categories and wages (BLS, May 2025) are American. A Gulf bank would have different products, complaint language and labour costs: the break-even in labels may transfer roughly, the break-even in dollars will not.
- **The error analysis is mostly model-assisted.** 183 of the 203 adjudications were made with help from Gemini, which is Method B: a disclosed conflict of interest. A 45-item human audit agreed on 82.2% (kappa 0.74) and showed no self-favouring pattern, but it cannot rule out other bias. Only 20 items plus the 45 audited ones are human judgements, and there is no second human rater. The labelling timing is also one person's work.
- **Costs rest on a 50-complaint timing sample.** The plausible range is $173–$598 per 1,000 labels across median and mean time and the two wages. The wage excludes benefits and overhead. The sample is 84% credit-reporting complaints, so it mostly measures that kind of complaint.
- **Method C was not run.** The brief offers it as an extension; it was not attempted.
- **The result depends on the window.** The category mix, the baseline, the largest error and the break-even all change between the six-month and three-year windows (Sections 2.2 and 4.7). A bank's own complaint mix may resemble neither.
- **Thin categories.** Five of 11 categories have fewer than 30 test complaints, and the smallest has 7. Macro-F1, the primary measure, gives these the same weight as the large categories, so the macro-F1 break-even rests partly on very few complaints.
- **Single draws at large sizes.** Sizes from 10,000 up were drawn once, so the shape of the curve between them carries draw-to-draw noise. The macro-F1 bracket against Flash-Lite (20,000–30,000) has no repeats.
- **Uncertainty is partly quantified.** The bootstrap intervals (Section 4.3) cover test-set sampling only. Method A's large-size results come from a single training draw, so training-sample variation is not in the intervals, and the break-even brackets themselves carry no interval.
- **The consumer's label is the reference.** All scores treat the consumer's chosen product as correct. Section 5 finds it wrong in about a third of reviewed disagreements, so absolute scores understate every method; the adjustment is rough and rests on 60–90 items per method.
- **One prompt, one provider, one snapshot.** Prompt v2 was designed on 200 dev complaints, and only one revision was allowed per window. The LLM results reflect one provider's models and prices at one date, and Flash's price doubles on 1 January 2027.

---

## Sources of tables and figures

| Item in this report | Source file |
|---|---|
| Filter funnel, dates, narrative shares (2.1, Finding 3 table) | `results/filter_log.txt`; `results/narrative_share_by_export.csv` (built by `src/11_report_tables.py`) |
| July 2026 daily decline, date-format and duplicate-file findings | `notes/logbook.md` (3 Nov 2026 data-quality findings; 14 Nov download entry) |
| Category mix, three-year window (Finding 4, second table) | `results/category_counts.csv`; `results/describe_log.txt` |
| Category mix, six-month window | `archive_6month/results/category_counts.csv` (copied from tag `six-month-baseline`); `notes/logbook.md` (5 Nov) |
| Category mix, ten-export window | `notes/logbook.md` (3 Nov, Numbers observed) |
| Majority-class accuracies 0.318 / 0.619 / 0.719 | `notes/logbook.md` (10 Nov; 3 Nov); `results/results_table.md` |
| Data-window changes, test-set correction, 20-character filter, exclusions | `notes/decisions.md` |
| Test, dev and pool sizes, test counts per category | `results/split_log.txt`; `notes/logbook.md` (14 Nov, step 4) |
| One-complaint effect on F1 (~14 and ~1.3 points) | `notes/logbook.md` (3 Nov, limitation note) |
| Model choice, thinking levels, validity rule, cost and time definitions | `notes/decisions.md`; `notes/assumptions.md` |
| Prompt v1–v3 dev results and adoption rule | `notes/prompts.md` |
| Spending-cap interruption, tokens per call, model agreement | `notes/logbook.md` (Step 7) |
| Prices on the run day, Flash price change on 1 Jan 2027 | `notes/evidence/pricing_2026-11-16.md`; `notes/assumptions.md` |
| Labelling time | `labelling/round2_timing_results.csv`; `notes/assumptions.md`; `notes/logbook.md` (Step 9) |
| Wages | `notes/evidence/bls_wages_2026-11-17.md` |
| Section 4.1 table | `results/results_table.md` (built by `src/06_results_table.py`) |
| Section 4.2 break-evens, labels per category, volumes | `results/break_even.md` and `results/break_even.csv` (built by `src/08_break_even.py`) |
| Draw ranges at 100, 500 and 2,000 | `results/method_a_raw.csv` |
| Section 4.3 per-category F1 and subset macro-F1 | `results/per_category_f1.csv` (built by `src/11_report_tables.py`) |
| Section 4.3 bootstrap intervals; Section 4.2 bootstrap sentence | `results/bootstrap.md` and `results/bootstrap.csv` (built by `src/12_bootstrap.py`) |
| Section 4.5 confusions | `results/results_table.md`; `results/method_a_confusion.csv`; `results/method_b_confusion_*.csv` |
| Section 4.7 six-month figures | `notes/logbook.md` (10 Nov entries) |
| Section 5: design, corrections, doesn't-fit decision | `notes/decisions.md` (17 and 23 Nov); `errors/sample_log.txt` |
| Section 5: audit agreement and bias check | `results/error_analysis_audit.md`; `results/error_analysis.md` (built by `src/15_error_analysis.py`) |
| Section 5: verdict shares, by method, adjusted accuracy, sensitivity | `results/error_analysis.md` and `results/error_analysis.csv` (built by `src/15_error_analysis.py`) |
| Section 5 examples | `errors/review_queue.json` (items E016, E003, E172, E004) |
| Figures 1 and 2 | `results/decision_chart.png`, `results/accuracy_chart.png` (built by `src/09_decision_chart.py`) |
| Figure 3 | `results/confusion_matrices.png` (built by `src/06_results_table.py`) |
