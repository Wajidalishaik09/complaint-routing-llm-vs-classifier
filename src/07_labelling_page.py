"""Build a 50-complaint labelling page for Method A's labelling cost.

Brief: "Estimate labelling cost as seconds per complaint x analyst hourly wage
/ 3,600, and state both assumptions. Time yourself labelling 50 complaints to
ground the seconds-per-complaint figure."

The 50 complaints were drawn at random (seed 2027, 17 Nov 2026) from the
TRAINING POOL only, never from the sealed test or dev sets, leaving out the 11
example complaints read during data description. The consumer's label is NOT
put in the page; it is written to a separate file so agreement can be checked
afterwards.

The drawn sample is saved in labelling/round2_sample_labels.csv and is the
record of what was labelled. If that file exists, the page is rebuilt from it
rather than redrawn. (An earlier 50-complaint trial was discarded and deleted;
its complaints were excluded from this draw, so a fresh draw with the same
seed would not give the same 50.)

Usage:  python src/07_labelling_page.py
Output: labelling/round2_label_50.html (and round2_sample_labels.csv on a first draw)
"""
import json
import pathlib
import re

import pandas as pd

ROUND = 2
SEED = 2027
N = 50
out = pathlib.Path("labelling")
out.mkdir(exist_ok=True)

pool = pd.read_parquet("data/splits/train_pool.parquet",
                       columns=["complaint_id", "narrative", "product"])
pool["complaint_id"] = pool["complaint_id"].astype(str)
seen = set(pathlib.Path("results/category_examples_ids.txt").read_text().split())
test = set(pd.read_parquet("data/splits/test_set.parquet")["complaint_id"].astype(str))
dev = set(pd.read_parquet("data/splits/dev_set.parquet")["complaint_id"].astype(str))
saved = out / f"round{ROUND}_sample_labels.csv"
if saved.exists():
    ids = pd.read_csv(saved, dtype={"complaint_id": str})["complaint_id"]
    sample = pool.set_index("complaint_id").loc[ids].reset_index()
else:
    eligible = pool[~pool["complaint_id"].isin(seen)]
    sample = eligible.sample(n=N, random_state=SEED).reset_index(drop=True)
assert len(sample) == N
assert not (set(sample["complaint_id"]) & (test | dev | seen))

# Category names and one-line descriptions: the same ones the LLM receives
# (prompts/v2.txt), so the human and the model work from the same definitions.
cats = []
for line in pathlib.Path("prompts/v2.txt").read_text().splitlines():
    m = re.match(r"- (.+?): (.+)$", line)
    if m:
        cats.append({"name": m.group(1), "desc": m.group(2)})
assert len(cats) == 11

if not saved.exists():
    sample[["complaint_id", "product"]].to_csv(saved, index=False)
items = [{"id": r.complaint_id, "text": r.narrative} for r in sample.itertuples()]
page = (pathlib.Path(__file__).with_name("07_labelling_template.html").read_text()
        .replace("__ITEMS__", json.dumps(items, ensure_ascii=False).replace("</", "<\\/"))
        .replace("__CATS__", json.dumps(cats, ensure_ascii=False))
        .replace("__ROUND__", str(ROUND)))
(out / f"round{ROUND}_label_50.html").write_text(page)
print(f"{N} complaints from the training pool (seed {SEED}); "
      f"0 from test/dev/examples.")
print(sample["product"].value_counts().to_string())
