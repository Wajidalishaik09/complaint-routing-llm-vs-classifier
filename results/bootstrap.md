# Paired bootstrap on the test set

Source: src/12_bootstrap.py. 10,000 resamples of the 2,000 test complaints with
replacement, seed 20261118. The same resample is used for all three methods on
each iteration (paired). 95% percentile intervals. Method A is the n=100,000
run; LLMs are the frozen prompt v2 test runs.

**Empty categories.** A category absent from a resample has undefined F1; it is
left out of that resample's macro average for all three methods. This happened
in 9 of 10,000 resamples (0.1%): Debt or credit management absent in 9.
No category of the 6-category measure was ever absent.

## Macro-F1, all 11 categories

| Quantity | Point estimate | 95% interval | Share of resamples > 0 |
|---|---|---|---|
| Method A (100,000) | 0.6976 | 0.6429 to 0.7461 |  |
| Flash | 0.7417 | 0.6806 to 0.7874 |  |
| Flash-Lite | 0.6682 | 0.6128 to 0.7126 |  |
| Flash minus Method A (100,000) | 0.0440 | -0.0014 to 0.0936 | 97.1% |
| Method A (100,000) minus Flash-Lite | 0.0295 | -0.0174 to 0.0750 | 89.2% |

## Macro-F1, 6 categories with ≥ 30 test complaints

| Quantity | Point estimate | 95% interval | Share of resamples > 0 |
|---|---|---|---|
| Method A (100,000) | 0.7972 | 0.7650 to 0.8255 |  |
| Flash | 0.7818 | 0.7522 to 0.8086 |  |
| Flash-Lite | 0.7168 | 0.6832 to 0.7460 |  |
| Flash minus Method A (100,000) | -0.0154 | -0.0416 to 0.0117 | 12.9% |
| Method A (100,000) minus Flash-Lite | 0.0805 | 0.0535 to 0.1087 | 100.0% |

## Accuracy

| Quantity | Point estimate | 95% interval | Share of resamples > 0 |
|---|---|---|---|
| Method A (100,000) | 0.8685 | 0.8530 to 0.8830 |  |
| Flash | 0.8315 | 0.8150 to 0.8475 |  |
| Flash-Lite | 0.7600 | 0.7410 to 0.7785 |  |
| Flash minus Method A (100,000) | -0.0370 | -0.0540 to -0.0205 | 0.0% |
| Method A (100,000) minus Flash-Lite | 0.1085 | 0.0905 to 0.1270 | 100.0% |
