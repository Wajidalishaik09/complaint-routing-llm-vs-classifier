"""Week 1 data description: example complaints per category.

The brief asks to describe the data with "counts per category, narrative
lengths, and examples". One example per category is drawn at random (seed 42)
from the filtered data. Run BEFORE src/03_split.py: the IDs of these examples
are written to results/category_examples_ids.txt, and the split excludes them
from the test and dev sets, so no complaint that was read here is ever scored.

Output: results/category_examples.md, results/category_examples_ids.txt
"""
import pandas as pd

SEED = 42
MAX_WORDS = 80

df = pd.read_parquet("data/interim/filtered.parquet",
                     columns=["complaint_id", "product", "date_received",
                              "narrative"])

lines = ["# Example complaints per category",
         "",
         "One complaint per product category, drawn at random (seed 42) from the",
         "filtered data before the test and dev sets were drawn. These complaints",
         "are excluded from the test and dev sets. Narratives are shown as",
         f"published, XXXX masks included, cut to the first {MAX_WORDS} words.",
         ""]
ids = []
for cat in sorted(df["product"].unique()):
    row = df[df["product"] == cat].sample(n=1, random_state=SEED).iloc[0]
    ids.append(str(row["complaint_id"]))
    words = str(row["narrative"]).split()
    text = " ".join(words[:MAX_WORDS]) + (" …" if len(words) > MAX_WORDS else "")
    lines += [f"## {cat}",
              f"Complaint ID {row['complaint_id']} · received "
              f"{str(row['date_received'])[:10]} · {len(words)} words",
              "",
              f"> {text}",
              ""]

with open("results/category_examples.md", "w") as f:
    f.write("\n".join(lines))
with open("results/category_examples_ids.txt", "w") as f:
    f.write("\n".join(ids) + "\n")
print(f"Saved results/category_examples.md and {len(ids)} IDs to "
      "results/category_examples_ids.txt")
