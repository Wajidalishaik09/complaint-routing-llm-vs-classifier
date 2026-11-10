"""Week 1 data description: example complaints per category.

The brief asks to describe the data with "counts per category, narrative
lengths, and examples". Examples are drawn from the TRAINING POOL only, so
no test or dev complaint is read. One example per category, seed 42.

Output: results/category_examples.md
"""
import pandas as pd

SEED = 42
MAX_WORDS = 80

pool = pd.read_parquet("data/splits/train_pool.parquet")

lines = ["# Example complaints per category",
         "",
         "One complaint per product category, drawn at random (seed 42) from the",
         "training pool only — never from the test or dev sets. Narratives are",
         f"shown as published, XXXX masks included, cut to the first {MAX_WORDS} words.",
         ""]
for cat in sorted(pool["product"].unique()):
    row = pool[pool["product"] == cat].sample(n=1, random_state=SEED).iloc[0]
    words = str(row["narrative"]).split()
    text = " ".join(words[:MAX_WORDS]) + (" …" if len(words) > MAX_WORDS else "")
    lines += [f"## {cat}",
              f"Complaint ID {row['complaint_id']} · received {str(row['date_received'])[:10]} · "
              f"{len(words)} words",
              "",
              f"> {text}",
              ""]

with open("results/category_examples.md", "w") as f:
    f.write("\n".join(lines))
print("Saved results/category_examples.md")
