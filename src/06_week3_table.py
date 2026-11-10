"""Week 3 deliverable: one table with both methods' test scores.

Reads only saved outputs - no model is trained and no API is called:
  results/learning_curve.csv                 (Method A)
  results/method_b/test_<model>_v2.jsonl     (Method B, frozen prompt v2)
Both methods are scored on the same sealed 2,000-complaint test set with
sklearn's defaults (macro-F1 over the categories present, which on this test
set is all 11). Costs and timings are week 4 and are not in this table.

Output: results/week3_table.csv, results/week3_table.md
"""
import json
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score

test = pd.read_parquet("data/splits/test_set.parquet")
label = dict(zip(test["complaint_id"].astype(str), test["product"]))
CATEGORIES = set(test["product"])

rows = []
majority = test["product"].value_counts()
rows.append({"method": f"Majority baseline (always \"{majority.index[0]}\")",
             "labelled_examples": 0, "runs": "-",
             "accuracy": round(majority.iloc[0] / len(test), 4),
             "macro_f1": None, "invalid_answers": None})

curve = pd.read_csv("results/learning_curve.csv")
raw = pd.read_csv("results/method_a_raw.csv")
for _, r in curve.iterrows():
    n = int(r["n"])
    reps = int((raw["n"] == n).sum())
    rows.append({"method": "Method A: TF-IDF + logistic regression",
                 "labelled_examples": n,
                 "runs": f"mean of {reps}" if reps > 1 else "1",
                 "accuracy": r["accuracy_mean"], "macro_f1": r["macro_f1_mean"],
                 "invalid_answers": None})

for model in ["gemini-3.5-flash-lite", "gemini-3.8-flash"]:
    resp = [json.loads(l) for l in open(f"results/method_b/test_{model}_v2.jsonl")]
    assert len(resp) == len(test), f"{model}: {len(resp)} rows"
    assert {str(x["complaint_id"]) for x in resp} == set(label), f"{model}: ids differ"
    y = [label[str(x["complaint_id"])] for x in resp]
    yhat = [x["prediction"] for x in resp]
    rows.append({"method": f"Method B: {model} (no training, prompt v2)",
                 "labelled_examples": 0, "runs": "1",
                 "accuracy": round(accuracy_score(y, yhat), 4),
                 "macro_f1": round(f1_score(y, yhat, average="macro"), 4),
                 "invalid_answers": sum(p not in CATEGORIES for p in yhat)})

table = pd.DataFrame(rows)
table["invalid_answers"] = table["invalid_answers"].astype("Int64")
table.to_csv("results/week3_table.csv", index=False)


def fmt(v, d=4):
    return "—" if v is None or pd.isna(v) else f"{v:.{d}f}"


md = ["# Week 3 — both methods' test scores",
      "",
      "Same sealed test set for every row: 2,000 complaints drawn at random",
      "(sha256 d3181cb6…). Method B was run once with the frozen prompt v2",
      "(sha256 1bf48dfa8c2a…) on 10 Nov 2026, temperature 0. Macro-F1 is the",
      "unweighted mean of the 11 per-category F1 scores. Costs and timings are",
      "week 4. Source: src/06_week3_table.py.",
      "",
      "| Method | Labelled examples | Runs | Accuracy | Macro-F1 | Invalid answers |",
      "|---|---|---|---|---|---|"]
for _, r in table.iterrows():
    inv = "—" if r["invalid_answers"] is None or pd.isna(r["invalid_answers"]) \
        else str(int(r["invalid_answers"]))
    md.append(f"| {r['method']} | {int(r['labelled_examples']):,} | {r['runs']} | "
              f"{fmt(r['accuracy'])} | {fmt(r['macro_f1'])} | {inv} |")
open("results/week3_table.md", "w").write("\n".join(md) + "\n")
print("\n".join(md))
