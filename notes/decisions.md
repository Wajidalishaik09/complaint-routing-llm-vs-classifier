# Methodological Decisions
Every choice here goes into the report's Methods section. Record the reason, not just the choice.

| Date | Decision | Alternative rejected | Why |
|---|---|---|---|
| 2026-11-03 | Random seed fixed at 42 for all splits and samples | Unseeded random | Reproducibility — anyone re-running the code gets the identical test set |
| 2026-11-03 | Stratified split on `product` | Simple random split | Without stratification a rare category could get <5 test examples, making macro-F1 noise |
| 2026-11-03 | Parquet for intermediate files | CSV | Faster reload, preserves dtypes, no re-parsing of long text fields |
| 2026-11-03 | Product category list taken from `value_counts()` on the downloaded data, not from a published doc | Using the CFPB field reference's category list | The field reference does not publish the Product values. The list must match the data exactly because Method B is scored on exact-match category names; a category spelled differently in the prompt would be counted as an invalid answer. |
