# Break-even: labels Method A needs to match each LLM

Source: src/08_break_even.py (reads saved outputs only). Same sealed
2,000-complaint test set for every score.

**How to read this.** The break-even size is the first measured training
size at which Method A reaches the LLM's score and stays there at every
larger size. The **measured bracket** is the primary answer. The
**interpolated** figure is a log-linear estimate between the two bracketing
points, not a measurement.

**Uncertainty.** Every cost figure rests on a 46.0-second mean
measured over 50 complaints, so figures are rounded to three significant
figures. The band from the median time at the main wage to the mean time
at the high wage ($173–$598 per 1,000 labels) is a better guide
to the real range than any single point estimate.

Inputs:
- Labelling time: 46.0 s mean per complaint (median 25.9 s), 50 complaints.
- Wage: $24.01/hour main (BLS, Customer Service Representatives in banks),
  $46.79/hour high (Compliance Officers in banks); wages only, no benefits.
- Labelling cost per 1,000 labels: $307 main, $598 high.
- LLM cost per 1,000 complaints routed: Flash-Lite $0.228, Flash $0.91.
- Rarest category in the training pool: Debt or credit management (0.24% of complaints).

## Headline

To match even the cheap LLM on macro-F1 (every category weighted equally, so the rare ones count), Method A needs 20,000–30,000 labels. Labelling 30,000 complaints costs about $9,200 at $24.01/hour: the same money would route about 40.4 million complaints through Flash-Lite. Against the capable LLM (Flash), Method A's point estimate stays below at every size measured up to 100,000 labels: its macro-F1 flattens at 0.6976, against Flash's 0.7417. The paired bootstrap (results/bootstrap.md) finds that gap suggestive rather than established.

## 1. The four break-evens

| Measure | LLM (score) | Measured bracket (primary) | Read as | Interpolated estimate | Individual runs (min–max) |
|---|---|---|---|---|---|
| Accuracy | Flash-Lite (0.7600) | between 100 (0.7543) and 500 (0.8180) labels | **just above 100 labels** | not quoted: inside run-to-run noise | 100: 0.7465–0.7590 (3 runs); 500: 0.8075–0.8255 (3 runs) |
| Accuracy | Flash (0.8315) | between 500 (0.8180) and 2,000 (0.8370) labels | **around 2,000 labels, not 'by 2,000'** | about 1,340 labels (interpolated) | 500: 0.8075–0.8255 (3 runs); 2,000: 0.8295–0.8480 (3 runs) |
| Macro-F1 | Flash-Lite (0.6682) | between 20,000 (0.6610) and 30,000 (0.6899) labels | **between 20,000 and 30,000 labels** | about 22,100 labels (interpolated) | 20,000: 1 run; 30,000: 1 run |
| Macro-F1 | Flash (0.7417) | **no crossing up to 100,000 labels** (Method A best 0.6976) | not matched (point estimate; see bootstrap) | none | — |

**Accuracy vs Flash-Lite: just above 100.** Flash-Lite's 0.7600 is 0.0057 above Method A's mean at 100, less than half the spread of the 3 runs there (0.7465–0.7590). All 3 runs are below and all 3 at 500 are above, so the bracket holds, but no point inside it can be pinned down; a log-linear interpolation (about 115) would imply precision the data do not have.

**Accuracy vs Flash: around 2,000, not by 2,000.** The mean at 2,000 (0.8370) exceeds Flash (0.8315), but 1 of 3 draws did not (lowest 0.8295). A bank labelling 2,000 complaints can expect to match Flash on accuracy, not to be sure of it.

**Finding — Macro-F1 vs Flash.** On Macro-F1 Method A's point
estimate stays below the capable LLM at every size measured. Method A scores 0.6913 at
50,000 labels and 0.6976 at 100,000, a gain of
+0.0063 for twice the labels, while Flash scores
0.7417. The curve has flattened 0.0441 below the
LLM: more labels of the same kind are not closing the measured gap. The paired
bootstrap (results/bootstrap.md) finds the gap itself suggestive rather than
established: the 95% interval on the difference marginally includes zero.

## 2. Break-even as labelling cost and equivalent LLM volume

Labelling cost for N labels = N × seconds × wage ÷ 3,600. Equivalent volume =
that cost ÷ (LLM cost per 1,000) × 1,000: the number of complaints the same
money would route through the LLM the crossing is measured against.

### Accuracy vs Flash-Lite ($0.228 per 1,000 routed)

| Labels | Basis | Per category (average) | Rarest category | Labelling cost, $24.01 | Same money routes | Labelling cost, $46.79 | Same money routes |
|---|---|---|---|---|---|---|---|
| 100 | bracket, lower | 9.09 | 0.240 | $30.7 | 135,000 complaints | $59.8 | 262,000 complaints |
| 500 | bracket, upper | 45.5 | 1.20 | $153 | 673,000 complaints | $299 | 1,310,000 complaints |

### Accuracy vs Flash ($0.91 per 1,000 routed)

| Labels | Basis | Per category (average) | Rarest category | Labelling cost, $24.01 | Same money routes | Labelling cost, $46.79 | Same money routes |
|---|---|---|---|---|---|---|---|
| 500 | bracket, lower | 45.5 | 1.20 | $153 | 169,000 complaints | $299 | 328,000 complaints |
| 2,000 | bracket, upper | 182 | 4.80 | $614 | 674,000 complaints | $1,200 | 1,310,000 complaints |
| 1,340 | **interpolated** | 122 | 3.22 | $411 | 451,000 complaints | $800 | 879,000 complaints |

### Macro-F1 vs Flash-Lite ($0.228 per 1,000 routed)

| Labels | Basis | Per category (average) | Rarest category | Labelling cost, $24.01 | Same money routes | Labelling cost, $46.79 | Same money routes |
|---|---|---|---|---|---|---|---|
| 20,000 | bracket, lower | 1,820 | 48.0 | $6,140 | 26,900,000 complaints | $12,000 | 52,400,000 complaints |
| 30,000 | bracket, upper | 2,730 | 72.1 | $9,200 | 40,400,000 complaints | $17,900 | 78,700,000 complaints |
| 22,100 | **interpolated** | 2,010 | 53.1 | $6,780 | 29,700,000 complaints | $13,200 | 58,000,000 complaints |

The two accuracy crossings give almost the same volume at their upper brackets (about 673,000 and 674,000). This is a coincidence of the measured sizes, not a finding: Flash costs 3.99 times Flash-Lite per complaint, and the upper brackets differ by a factor of 4 (2,000 vs 500 labels), so the two cancel.

Per category = labels ÷ 11, an average only: the data are imbalanced.
Rarest category = labels × 0.24% (its share of the training pool): the expected number of Debt or credit management
complaints in a random draw of that size from the training pool.

## 3. In words

- **Accuracy vs Flash-Lite:** Method A catches up just above 100 labels. Labelling 100–500 complaints costs about $30.7–$153 at $24.01/hour, the same as routing about 135,000–673,000 complaints through Flash-Lite ($59.8–$299 and 262,000–1,310,000 at $46.79/hour).
- **Accuracy vs Flash:** Method A catches up around 2,000 labels (bracket 500–2,000; 1 of 3 draws at 2,000 fell short). Labelling 2,000 complaints costs about $614 at $24.01/hour, the same as routing about 674,000 complaints through Flash (about $1,200 and 1,310,000 at $46.79/hour).
- **Macro-F1 vs Flash-Lite:** Method A catches up between 20,000 and 30,000 labels (about 22,100 interpolated). Labelling 30,000 complaints costs about $9,200 at $24.01/hour, the same as routing about 40,400,000 complaints through Flash-Lite (about $17,900 and 78,700,000 at $46.79/hour).
- **Macro-F1 vs Flash:** no break-even. Method A's curve flattens at 0.6976, below Flash's 0.7417, at every size up to 100,000 labels (point estimate; the gap is suggestive rather than established, see results/bootstrap.md).
