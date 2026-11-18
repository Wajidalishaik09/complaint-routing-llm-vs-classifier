"""Paired bootstrap on the sealed test set: is the macro-F1 gap larger than noise?

The 2,000 test complaints are resampled with replacement B = 10,000 times
(seed recorded below). On each iteration the SAME resample is used for all
three methods, so the differences are paired and the variance from which
complaints happen to be in the test set is shared, not double-counted.

Per-complaint predictions are read from saved files (no model is retrained):
  Method A, n=100,000   results/method_a_test_predictions.csv
  Flash-Lite, Flash     results/method_b/test_<model>_v2.jsonl
Flash-Lite's one INVALID answer stays wrong in every resample.

Measures per resample: accuracy; macro-F1 over all 11 categories; macro-F1
over the 6 categories with >= 30 complaints in the full test set (fixed set).
Empty categories: if a resample holds no complaint of a category, its F1 is
undefined; that category is left out of that resample's macro average for
all three methods (same exclusion for all, so the comparison stays paired),
and how often this happened is reported. It is not treated as zero.
A category with complaints but no correct prediction scores F1 = 0, as in
the main results.

Output: results/bootstrap.csv, results/bootstrap.md
"""
import json

import numpy as np
import pandas as pd

SEED = 20261118
B = 10_000
CHUNK = 500

test = pd.read_parquet("data/splits/test_set.parquet")
test["complaint_id"] = test["complaint_id"].astype(str)
ids = test["complaint_id"].tolist()
labels = sorted(test["product"].unique())
code = {c: i for i, c in enumerate(labels)}
y = np.array([code[c] for c in test["product"]])
K, N = len(labels), len(ids)
big = np.bincount(y, minlength=K) >= 30

preds = {"Method A (100,000)": pd.read_csv("results/method_a_test_predictions.csv",
                                          dtype={"complaint_id": str})
         .set_index("complaint_id")["prediction"].to_dict()}
for m, name in (("gemini-3.8-flash", "Flash"), ("gemini-3.5-flash-lite", "Flash-Lite")):
    rows = [json.loads(l) for l in open(f"results/method_b/test_{m}_v2.jsonl")]
    preds[name] = {str(r["complaint_id"]): r["prediction"] for r in rows if r.get("error") is None}
P = {k: np.array([code.get(v[c], -1) for c in ids]) for k, v in preds.items()}  # -1 = INVALID

Y = np.eye(K)[y]                                      # N x K
mats = {k: (np.eye(K + 1)[np.where(p < 0, K, p)][:, :K],      # predicted one-hot
            Y * (p == y)[:, None]) for k, p in P.items()}     # true-positive one-hot


def scores(W):
    """W: R x N weights (how often each complaint is drawn). Returns dict of R-vectors."""
    sup = W @ Y
    present = sup > 0
    out = {"_empty": (~present).sum(axis=1)}
    for k, (Pm, Tm) in mats.items():
        tp, pc = W @ Tm, W @ Pm
        with np.errstate(invalid="ignore", divide="ignore"):
            f1 = np.where(present, 2 * tp / (sup + pc), np.nan)
        out[(k, "accuracy")] = tp.sum(axis=1) / W.sum(axis=1)
        out[(k, "macro_f1_all_11")] = np.nanmean(f1, axis=1)
        out[(k, "macro_f1_6_large")] = np.nanmean(f1[:, big], axis=1)
    return out, present


# Point estimates on the actual test set (weights all 1) - must match the report.
point, _ = scores(np.ones((1, N)))

rng = np.random.default_rng(SEED)
parts, empty_by_cat = [], np.zeros(K, dtype=int)
for start in range(0, B, CHUNK):
    idx = rng.integers(0, N, size=(CHUNK, N))
    W = np.zeros((CHUNK, N))
    np.add.at(W, (np.arange(CHUNK)[:, None], idx), 1)
    s, present = scores(W)
    empty_by_cat += (~present).sum(axis=0)
    parts.append(s)
boot = {k: np.concatenate([p[k] for p in parts]) for k in parts[0]}

methods = list(P)
measures = ["macro_f1_all_11", "macro_f1_6_large", "accuracy"]
rows = []
for meas in measures:
    for m in methods:
        v = boot[(m, meas)]
        rows.append({"measure": meas, "quantity": m, "point": point[(m, meas)][0],
                     "ci_low": np.percentile(v, 2.5), "ci_high": np.percentile(v, 97.5),
                     "share_positive": np.nan})
    for a, b in (("Flash", "Method A (100,000)"), ("Method A (100,000)", "Flash-Lite")):
        d = boot[(a, meas)] - boot[(b, meas)]
        rows.append({"measure": meas, "quantity": f"{a} minus {b}",
                     "point": point[(a, meas)][0] - point[(b, meas)][0],
                     "ci_low": np.percentile(d, 2.5), "ci_high": np.percentile(d, 97.5),
                     "share_positive": (d > 0).mean()})
res = pd.DataFrame(rows)
res.to_csv("results/bootstrap.csv", index=False)

emp = pd.Series(empty_by_cat, index=labels)
emp = emp[emp > 0]
n_any_empty = int((boot["_empty"] > 0).sum())

M = {"macro_f1_all_11": "Macro-F1, all 11 categories",
     "macro_f1_6_large": "Macro-F1, 6 categories with ≥ 30 test complaints",
     "accuracy": "Accuracy"}
md = ["# Paired bootstrap on the test set",
      "",
      f"Source: src/12_bootstrap.py. {B:,} resamples of the 2,000 test complaints with",
      f"replacement, seed {SEED}. The same resample is used for all three methods on",
      "each iteration (paired). 95% percentile intervals. Method A is the n=100,000",
      "run; LLMs are the frozen prompt v2 test runs.",
      "",
      "**Empty categories.** A category absent from a resample has undefined F1; it is",
      "left out of that resample's macro average for all three methods. This happened",
      f"in {n_any_empty:,} of {B:,} resamples ({n_any_empty / B:.1%}): "
      + "; ".join(f"{c} absent in {n:,}" for c, n in emp.items()) + ".",
      "No category of the 6-category measure was ever absent." if not any(big[[labels.index(c) for c in emp.index]]) else "",
      ""]
for meas in measures:
    md += [f"## {M[meas]}", "",
           "| Quantity | Point estimate | 95% interval | Share of resamples > 0 |",
           "|---|---|---|---|"]
    for r in res[res["measure"] == meas].itertuples():
        share = "" if np.isnan(r.share_positive) else f"{r.share_positive:.1%}"
        md.append(f"| {r.quantity} | {r.point:.4f} | {r.ci_low:.4f} to {r.ci_high:.4f} | {share} |")
    md.append("")
open("results/bootstrap.md", "w").write("\n".join(md))
print("\n".join(md))
