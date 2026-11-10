"""Day 1 — The category count table. Week 1 checkpoint deliverable.

Memory-lean: word counts via a space count rather than building a list
per narrative, and only the columns needed are loaded.

Usage:  python src/01_describe.py
Output: results/category_counts.csv, results/narrative_lengths.png
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

df = pd.read_parquet("data/interim/filtered.parquet",
                     columns=["product", "narrative"])

# Cheap word count: spaces + 1. Avoids building a Python list per row.
df["n_words"] = df["narrative"].str.count(" ").astype("int32") + 1
df = df.drop(columns=["narrative"])

s = df.groupby("product").agg(
    n=("n_words", "size"),
    median_words=("n_words", "median"),
    p90_words=("n_words", lambda x: x.quantile(0.90)),
).sort_values("n", ascending=False)
s["pct"] = (100 * s["n"] / s["n"].sum()).round(2)
s = s[["n", "pct", "median_words", "p90_words"]]
s.to_csv("results/category_counts.csv")

print(s.to_string())
print(f"\nTOTAL {len(df):,} complaints across {len(s)} categories")
print(f"Largest category is {s['pct'].iloc[0]:.1f}% of the data")
print("  -> macro-F1 is reported alongside accuracy because a model that")
print("     always predicted this one category would score well on accuracy.")

print("\nExpected test-set examples per category (2,000 drawn at random; "
      "actual counts vary):")
est = (2000 * s["n"] / s["n"].sum()).round(0).astype(int)
for cat, e in est.items():
    flag = "  << thin" if e < 30 else ""
    print(f"  {e:>5}  {cat}{flag}")

small = s[s["n"] < 2000]
if len(small):
    print("\n!! categories under 2,000 examples (note in Limitations):")
    print(small.to_string())

print(f"\nNarrative length: median {df['n_words'].median():.0f} words, "
      f"90th pct {df['n_words'].quantile(0.9):.0f}, "
      f"max {df['n_words'].max():,}")

fig, ax = plt.subplots(figsize=(8, 4))
ax.hist(np.clip(df["n_words"].values, 0, 1500), bins=60, color="#14213d")
ax.set_xlabel("Narrative length (words, clipped at 1500)")
ax.set_ylabel("Complaints")
ax.set_title("Distribution of complaint narrative lengths")
fig.tight_layout()
fig.savefig("results/narrative_lengths.png", dpi=150)
print("\nSaved results/category_counts.csv and results/narrative_lengths.png")
