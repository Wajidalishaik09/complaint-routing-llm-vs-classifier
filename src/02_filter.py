"""Day 1 — Load all six monthly exports, filter, dedupe, save.

Handles two quirks found in the real data:
  1. August 2026 uses DD/MM/YYYY dates; the other five use ISO YYYY-MM-DD.
     Parsed per-file by sniffing row 2, so no date is silently lost.
  2. Complaint IDs are de-duplicated across files as a safety net against
     any overlap between exports (leakage guard).

Usage:  python src/02_filter.py
Output: data/interim/filtered.parquet
"""
import glob
import pandas as pd

NARR = "Consumer complaint narrative"
PROD = "Product"
DATE = "Date received"
CID = "Complaint ID"
USE = [DATE, PROD, "Sub-product", "Issue", "Sub-issue", NARR, "Company", CID]
CUTOFF = pd.Timestamp("2023-08-31")
CHUNK = 200_000

files = sorted(f for f in glob.glob("data/raw/*.csv") if " 2.csv" not in f)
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

        # Filter 1 — narrative present and non-trivial
        chunk = chunk[chunk[NARR].notna()]
        if chunk.empty:
            continue
        chunk = chunk[chunk[NARR].astype(str).str.strip().str.len() > 20]
        if chunk.empty:
            continue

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
