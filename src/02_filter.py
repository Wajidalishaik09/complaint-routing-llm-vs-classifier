"""Load the 17 exports (Sep 2023 - Aug 2026), filter, dedupe, save.

Handles two quirks found in the real data:
  1. August 2026 uses DD/MM/YYYY dates; the other sixteen use ISO YYYY-MM-DD.
     Parsed per-file by sniffing row 2, so no date is silently lost.
  2. Complaint IDs are de-duplicated across files as a safety net against
     any overlap between exports (leakage guard).

Usage:  python src/02_filter.py
Output: data/interim/filtered.parquet
"""
import pathlib
import pandas as pd

NARR = "Consumer complaint narrative"
PROD = "Product"
DATE = "Date received"
CID = "Complaint ID"
USE = [DATE, PROD, "Sub-product", "Issue", "Sub-issue", NARR, "Company", CID]
CUTOFF = pd.Timestamp("2023-08-31")
CHUNK = 200_000

# Window: every export from September 2023 to August 2026 (17 files).
# At the 13 Nov 2026 one-to-one Dr. Guha said six months (Mar-Aug 2026, the
# brief's example) is not enough and asked for a much longer window. The
# brief keeps only complaints received after August 2023, when the CFPB
# changed its product categories, so September 2023 is the earliest usable
# month and this is the longest window the brief allows. The completed
# six-month version is kept as a baseline (git tag six-month-baseline).
# Recorded in notes/decisions.md.
WINDOW = [
    "CCDB_Export_5_September_2023_through_March_2024.csv",
    "CCDB_Export_6_April_2024_through_July_2024.csv",
    "CCDB_Export_7_August_2024_through_October_2024.csv",
    "CCDB_Export_8_November_2024_through_December_2024.csv",
    "CCDB_Export_9_January_2025_through_February_2025.csv",
    "CCDB_Export_10_March_2025_through_April_2025.csv",
    "CCDB_Export_11_May_2025_through_June_2025.csv",
    "CCDB_Export_12_July_2025_through_August_2025.csv",
    "CCDB_Export_13_September_2025_through_October_2025.csv",
    "CCDB_Export_14_November_2025_through_December_2025.csv",
    "CCDB_Export_15_January_2026_through_February_2026.csv",
    "CCDB_Export_16_March_2026.csv",
    "CCDB_Export_17_April_2026.csv",
    "CCDB_Export_18_May_2026.csv",
    "CCDB_Export_19_June_2026.csv",
    "CCDB_Export_20_July_2026.csv",
    "CCDB_Export_21_August_2026.csv",
]
files = [f"data/raw/{n}" for n in WINDOW]
missing = [f for f in files if not pathlib.Path(f).exists()]
if missing:
    raise SystemExit(f"missing expected exports: {missing}")
if not files:
    raise SystemExit("No CSVs in data/raw/")
print(f"{len(files)} files\n")


def sniff_dayfirst(path):
    """ISO dates look like 2026-03-09; the other style like 04/08/2026."""
    with open(path, encoding="utf-8", errors="replace") as fh:
        fh.readline()
        first = fh.readline()[:10]
    return "/" in first


total_in = 0
parts = []
for path in files:
    dayfirst = sniff_dayfirst(path)
    fmt = "DD/MM/YYYY" if dayfirst else "ISO"
    rows_in = kept = 0

    for chunk in pd.read_csv(path, usecols=USE, chunksize=CHUNK,
                             low_memory=False):
        rows_in += len(chunk)

        # Filter 1 — narrative present
        chunk = chunk[chunk[NARR].notna()]
        if chunk.empty:
            continue
        # The brief says "keep only complaints that have a narrative" and
        # nothing more, so no minimum-length filter is applied. (An earlier
        # 20-character filter was removed on 10 Nov 2026; it removed 0 rows.)

        # Filter 2 — received after August 2023
        chunk[DATE] = pd.to_datetime(chunk[DATE], dayfirst=dayfirst,
                                     errors="coerce")
        bad = chunk[DATE].isna().sum()
        if bad:
            print(f"  !! {bad} unparseable dates in {path}")
        chunk = chunk[chunk[DATE] > CUTOFF]
        if chunk.empty:
            continue

        kept += len(chunk)
        parts.append(chunk)

    total_in += rows_in
    print(f"{path.split('/')[-1]:<40} {fmt:<11} "
          f"{rows_in:>9,} -> {kept:>8,}")

df = pd.concat(parts, ignore_index=True)
print(f"\n{'combined':<40} {'':<11} {total_in:>9,} -> {len(df):>8,}")

before = len(df)
df = df.drop_duplicates(subset=[CID])
print(f"{'after dedupe on Complaint ID':<40} {'':<11} "
      f"{before:>9,} -> {len(df):>8,}   ({before - len(df):,} removed)")

df = df.rename(columns={
    NARR: "narrative", PROD: "product", "Sub-product": "sub_product",
    "Issue": "issue", "Sub-issue": "sub_issue", "Company": "company",
    DATE: "date_received", CID: "complaint_id",
}).reset_index(drop=True)

df.to_parquet("data/interim/filtered.parquet", index=False)

print(f"\nSAVED data/interim/filtered.parquet")
print(f"  {len(df):,} complaints · {df['product'].nunique()} categories")
print(f"  dates {df['date_received'].min().date()} "
      f"to {df['date_received'].max().date()}")
print("\nFUNNEL FOR YOUR LOGBOOK AND REPORT:")
print(f"  raw rows across all monthly exports : {total_in:,}")
print(f"  with a usable narrative + post-Aug-2023 : {before:,}")
print(f"  after de-duplicating Complaint ID : {len(df):,}")
