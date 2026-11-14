"""Seal the test and dev sets. RUN THIS ONCE PER DATA WINDOW. NEVER AGAIN.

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

# Flag any category too small to appear reliably in a 2,000-complaint random draw.
counts = df["product"].value_counts()
tiny = counts[counts < 10].index.tolist()
if tiny:
    print(f"!! categories with <10 rows (note as a limitation): {tiny}")

# Complaints that must never be scored: the 200 dev complaints of the
# six-month version (used to design prompts v1 and v2) and the 11 complaints
# read as category examples (results/category_examples_ids.txt). They are
# kept out of the test and dev draws and go to the training pool instead.
old_dev = pd.read_parquet("archive_6month/dev_set.parquet")["complaint_id"]
examples = pathlib.Path("results/category_examples_ids.txt").read_text().split()
exclude = set(old_dev.astype(str)) | set(examples)
is_excl = df["complaint_id"].astype(str).isin(exclude)
print(f"excluded from test/dev draws: {is_excl.sum()} "
      f"(old dev {old_dev.size}, examples {len(examples)})")

# Drawn at random, as the brief specifies. An earlier version of this script
# stratified on product; that deviated from the brief and was corrected on
# 5 Nov 2026. Stratifying would pin each category's test count exactly, but
# the brief says "a test set of 2,000 complaints drawn at random" and the
# brief is the specification. See notes/decisions.md and archive_v1_stratified/.
eligible, held = df[~is_excl], df[is_excl]
rest, test = train_test_split(eligible, test_size=2000, random_state=SEED)
rest, dev = train_test_split(rest, test_size=200, random_state=SEED)
pool = pd.concat([rest, held])

test.to_parquet(SPLITS / "test_set.parquet")
dev.to_parquet(SPLITS / "dev_set.parquet")
pool.to_parquet(SPLITS / "train_pool.parquet")

print(f"test  {len(test):>8,}   SEALED")
print(f"dev   {len(dev):>8,}   prompt design only")
print(f"pool  {len(pool):>8,}   training draws come from here")
print(f"\nseed = {SEED}")
print("\nTest-set category counts (a random draw will not match the full\ndata exactly - that is expected, and is the cost of following the brief):")
cmp = pd.DataFrame({
    "test_n": test["product"].value_counts(),
    "test_pct": (100 * test["product"].value_counts(normalize=True)).round(2),
    "full_pct": (100 * df["product"].value_counts(normalize=True)).round(2),
})
cmp["expected_n"] = (2000 * cmp["full_pct"] / 100).round(0).astype(int)
print(cmp.to_string())
print("\nNOW RUN:")
print('  shasum -a 256 data/splits/test_set.parquet >> notes/checksums.txt')
print('  git add -A && git commit -m "Seal test and dev sets (seed 42)"')
