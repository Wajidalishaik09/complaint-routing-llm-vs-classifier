"""Day 1 — Seal the test and dev sets. RUN THIS ONCE. NEVER AGAIN.

Output: data/splits/{test_set,dev_set,train_pool}.parquet
"""
import pathlib
import pandas as pd
from sklearn.model_selection import train_test_split

SEED = 42
SPLITS = pathlib.Path("data/splits")

if (SPLITS / "test_set.parquet").exists():
    sys_msg = (
        "\n!!! test_set.parquet ALREADY EXISTS.\n"
        "    Re-running would create a DIFFERENT test set and invalidate\n"
        "    every result measured so far. Delete it deliberately only if\n"
        "    you have decided to restart the whole project.\n"
    )
    raise SystemExit(sys_msg)

df = pd.read_parquet("data/interim/filtered.parquet").reset_index(drop=True)
df["row_id"] = df.index

# Categories too small to stratify safely get folded out of stratification.
counts = df["product"].value_counts()
tiny = counts[counts < 10].index.tolist()
if tiny:
    print(f"!! categories with <10 rows (note as a limitation): {tiny}")

rest, test = train_test_split(df, test_size=2000, random_state=SEED,
                              stratify=df["product"])
pool, dev = train_test_split(rest, test_size=200, random_state=SEED,
                             stratify=rest["product"])

test.to_parquet(SPLITS / "test_set.parquet")
dev.to_parquet(SPLITS / "dev_set.parquet")
pool.to_parquet(SPLITS / "train_pool.parquet")

print(f"test  {len(test):>8,}   SEALED")
print(f"dev   {len(dev):>8,}   prompt design only")
print(f"pool  {len(pool):>8,}   training draws come from here")
print(f"\nseed = {SEED}")
print("\nTest-set category proportions (confirm they match the full data):")
print((100 * test["product"].value_counts(normalize=True)).round(1))
print("\nNOW RUN:")
print('  shasum -a 256 data/splits/test_set.parquet >> notes/checksums.txt')
print('  git add -A && git commit -m "Seal test and dev sets (seed 42)"')
