"""Tables for the report that were not yet saved as files.

Reads saved outputs only (no training, no API calls).
  results/per_category_f1.csv        per-category F1 for Method A (n=100,000)
                                     and both LLMs, with test counts; plus
                                     macro-F1 over all 11 and over the
                                     categories with >= 30 test complaints
  results/narrative_share_by_export.csv
                                     share of complaints with a published
                                     narrative, per export file, from
                                     results/filter_log.txt
"""
import json
import re

import pandas as pd
from sklearn.metrics import f1_score

test = pd.read_parquet("data/splits/test_set.parquet")
test["complaint_id"] = test["complaint_id"].astype(str)
truth = dict(zip(test["complaint_id"], test["product"]))
labels = sorted(test["product"].unique())
counts = test["product"].value_counts()

preds = {"method_a_100k": pd.read_csv("results/method_a_test_predictions.csv",
                                      dtype={"complaint_id": str})
         .set_index("complaint_id")["prediction"].to_dict()}
for m in ("gemini-3.5-flash-lite", "gemini-3.8-flash"):
    rows = [json.loads(l) for l in open(f"results/method_b/test_{m}_v2.jsonl")]
    preds[m] = {str(r["complaint_id"]): r["prediction"] for r in rows if r.get("error") is None}

ids = list(truth)
y = [truth[c] for c in ids]
table = pd.DataFrame({"test_n": counts.reindex(labels)})
for m, p in preds.items():
    yhat = [p[c] for c in ids]
    table[f"f1_{m}"] = f1_score(y, yhat, labels=labels, average=None)
table = table.sort_values("test_n", ascending=False)
big = table["test_n"] >= 30
summary = pd.DataFrame(
    {c: [table[c].mean(), table.loc[big, c].mean()] for c in table.columns if c.startswith("f1_")},
    index=["macro_f1_all_11", f"macro_f1_{int(big.sum())}_with_test_n_ge_30"])
out = pd.concat([table, summary])
out.index.name = "category"
out.round(4).to_csv("results/per_category_f1.csv")
print(out.round(3).to_string())

# Narrative share per export, from the filter log
rows = []
for line in open("results/filter_log.txt"):
    m = re.match(r"CCDB_Export_\d+_(.+?)\.csv\s+\S+\s+([\d,]+) ->\s+([\d,]+)", line)
    if m:
        raw, kept = (int(x.replace(",", "")) for x in m.group(2, 3))
        rows.append({"export": m.group(1).replace("_", " "), "complaints": raw,
                     "with_narrative": kept, "share_pct": round(kept / raw * 100, 4)})
share = pd.DataFrame(rows)
assert len(share) == 17
share.to_csv("results/narrative_share_by_export.csv", index=False)
print(share.to_string(index=False))
