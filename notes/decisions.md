# Methodological Decisions
Every choice here goes into the report's Methods section. Record the reason, not just the choice.

| Date | Decision | Alternative rejected | Why |
|---|---|---|---|
| 2026-11-03 | Random seed fixed at 42 for all splits and samples | Unseeded random | Reproducibility — anyone re-running the code gets the identical test set |
| 2026-11-03 | Stratified split on `product` | Simple random split | Without stratification a rare category could get <5 test examples, making macro-F1 noise |
| 2026-11-03 | Parquet for intermediate files | CSV | Faster reload, preserves dtypes, no re-parsing of long text fields |
| 2026-11-03 | Product category list taken from `value_counts()` on the downloaded data, not from a published doc | Using the CFPB field reference's category list | The field reference does not publish the Product values. The list must match the data exactly because Method B is scored on exact-match category names; a category spelled differently in the prompt would be counted as an invalid answer. |
| 2026-11-03 | Ran in the existing Anaconda `base` environment rather than a project venv | A dedicated .venv | base already provided pandas, scikit-learn, matplotlib and pyarrow. For the reproducibility deliverable the exact package versions must therefore be captured with `conda list --export > notes/environment.txt` and committed, since the environment is not isolated to this project. |
| 2026-11-03 | Report macro-F1 as the primary measure, accuracy secondary | Accuracy as primary | The majority-class baseline scores 0.619 accuracy while reading no text. Accuracy gains only 0.3pp from 10k to 50k training examples while macro-F1 gains 3.7pp, so accuracy is saturated by the dominant 61.9% category and does not track the model's actual learning. |
| 2026-11-03 | Report per-category F1 alongside its test count, and a secondary macro-F1 over categories with >=30 test examples | Overall macro-F1 alone | The two measures differ by 10pp (0.7018 vs 0.8040). Reporting only the overall figure hides that four categories are measured on 7-27 complaints. Pending Dr. Guha's decision on which is the headline. |
