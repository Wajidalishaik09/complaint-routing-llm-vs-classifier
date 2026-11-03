"""Day 1 — Load the raw CFPB export and inspect it.

Usage:  python src/01_load.py data/raw/<your-file>.csv
"""
import sys
import pandas as pd

path = sys.argv[1] if len(sys.argv) > 1 else None
if not path:
    sys.exit("Pass the raw file path: python src/01_load.py data/raw/<file>.csv")

df = pd.read_csv(path, low_memory=False)

print("=" * 70)
print("ROWS:", f"{len(df):,}")
print("=" * 70)
print("\nCOLUMNS (copy the exact strings — they contain spaces):")
for c in df.columns:
    print(f"  {c!r}")

# CFPB column names as published; adjust if your export differs.
NARR = "Consumer complaint narrative"
PROD = "Product"
DATE = "Date received"

print("\n" + "=" * 70)
if NARR in df.columns:
    n = df[NARR].notna().sum()
    print(f"NARRATIVES PRESENT: {n:,} of {len(df):,}  ({100*n/len(df):.1f}%)")
else:
    print(f"!! Column {NARR!r} not found — check the list above and edit NARR")

if PROD in df.columns:
    print("\nPRODUCT CATEGORIES:")
    vc = df[PROD].value_counts()
    for name, cnt in vc.items():
        print(f"  {cnt:>8,}  {100*cnt/len(df):>5.1f}%  {name}")
    print(f"\n  {len(vc)} distinct categories")

if DATE in df.columns:
    d = pd.to_datetime(df[DATE], errors="coerce")
    print(f"\nDATE RANGE: {d.min().date()} to {d.max().date()}")

print("\n" + "=" * 70)
print("SAMPLE NARRATIVES — read these yourself, don't skip this")
print("=" * 70)
if NARR in df.columns:
    for i, (_, r) in enumerate(df[df[NARR].notna()].head(3).iterrows(), 1):
        print(f"\n--- {i} --- label: {r.get(PROD, '?')}")
        print(str(r[NARR])[:400])
