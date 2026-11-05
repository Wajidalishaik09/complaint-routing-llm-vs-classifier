# Archive: superseded v1 results (3 Nov 2026)

These are the outputs of the FIRST, non-compliant run, kept for the audit trail.
They are NOT the project's results. Do not cite them.

What was wrong with them:
1. Data window — used 10 monthly exports (Jul 2025 – Aug 2026, 648,257
   complaints). The brief specifies "one or two recent export files, for
   example those covering March to August 2026".
2. Test set sampling — drawn with stratify=product. The brief specifies
   "a test set of 2,000 complaints drawn at random".

Both deviations were found on 5 Nov 2026 when the brief was re-read against
the implementation, and corrected the same day.

v1 figures, for reference in the report's discussion of the window effect:
  dataset            648,257 complaints, 11 categories, largest 61.9%
  smallest category  7 test examples
  accuracy           0.8695
  macro-F1           0.7018
  macro-F1 (>=30 test examples, 7 categories)  0.8040
  test_set.parquet SHA-256
    c133f5ec6071ddc9288eef237f8d8e1b6d3a8e90625e6f30810522b7366c0bf7
