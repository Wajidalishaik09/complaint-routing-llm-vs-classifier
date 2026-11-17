"""Results table: the brief's four measures for every method, plus a
confusion matrix for each method, all on the same sealed 2,000-complaint
test set.

Reads only saved outputs - no model is trained and no API is called:
  results/learning_curve.csv, results/method_a_raw.csv   (Method A)
  results/method_a_confusion.csv                          (Method A, n=100,000)
  results/method_b/test_<model>_v2.jsonl                  (Method B, frozen v2)

Four measures (brief, "Measurements"):
  accuracy, macro-F1 (all 11 categories weighted equally),
  cost per 1,000 complaints, time per 1,000 complaints.
LLM cost = recorded input tokens x input price + recorded (output + thinking)
tokens x output price, at the published prices on the run day (16 Nov 2026,
notes/evidence/pricing_2026-11-16.md). Method A's running cost is close to
zero; its one-off labelling cost = labels x 46.0 s (mean of 50 timed
complaints, labelling/round2_timing_results.csv) x wage / 3,600, at $24.01/hour
(main) and $46.79/hour (high), BLS OEWS May 2025 for banks
(notes/evidence/bls_wages_2026-11-17.md). Reported to three significant
figures.

Output: results/results_table.csv, results/results_table.md,
        results/method_b_confusion_<model>.csv,
        results/confusion_matrices.png
"""
import json
import math
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix

RUN_DATE = "16 Nov 2026"
PRICES = {  # USD per 1M tokens: (input, output incl. thinking), run-day prices
    "gemini-3.5-flash-lite": (0.30, 2.50),
    "gemini-3.8-flash": (0.75, 3.75),
}
INVALID = "INVALID"
WAGES = (24.01, 46.79)  # USD/hour: main, high (BLS OEWS May 2025, NAICS 5220A1)
SEC_PER_LABEL = pd.read_csv("labelling/round2_timing_results.csv")["seconds"].mean()


def sig3(x):
    return round(x, 2 - int(math.floor(math.log10(abs(x)))))


def usd3(x):
    v = sig3(x)
    d = max(0, 2 - int(math.floor(math.log10(abs(v)))))
    return f"${v:,.{d}f}"


def labelling_cell(n):
    main, high = (n * SEC_PER_LABEL * w / 3600 for w in WAGES)
    return f"≈0 running + one-off labelling ≈{usd3(main)} ({usd3(high)} at high wage)"

test = pd.read_parquet("data/splits/test_set.parquet")
label = dict(zip(test["complaint_id"].astype(str), test["product"]))
LABELS = sorted(test["product"].unique())
N = len(test)

rows = []
majority = test["product"].value_counts()
rows.append({"method": f"Majority baseline (always \"{majority.index[0]}\")",
             "labelled_examples": 0, "runs": "-",
             "accuracy": round(majority.iloc[0] / N, 4), "macro_f1": None,
             "invalid_answers": None, "cost_per_1000_usd": None,
             "seconds_per_1000": None})

# Method A: running cost is local computing (close to zero), plus the one-off
# cost of labelling the n training examples. Time = prediction time on the 2,000 test complaints, per 1,000.
curve = pd.read_csv("results/learning_curve.csv")
raw = pd.read_csv("results/method_a_raw.csv")
for _, r in curve.iterrows():
    n = int(r["n"])
    reps = int((raw["n"] == n).sum())
    rows.append({"method": "Method A: TF-IDF + logistic regression",
                 "labelled_examples": n,
                 "runs": f"mean of {reps}" if reps > 1 else "1",
                 "accuracy": r["accuracy_mean"], "macro_f1": r["macro_f1_mean"],
                 "invalid_answers": None,
                 "cost_per_1000_usd": labelling_cell(n),
                 "seconds_per_1000": r["sec_per_1000"]})

cms = {"Method A (n=100,000)":
       pd.read_csv("results/method_a_confusion.csv", index_col=0)}

for model, (p_in, p_out) in PRICES.items():
    recs = [json.loads(l) for l in open(f"results/method_b/test_{model}_v2.jsonl")]
    ok = [x for x in recs if x.get("error") is None]  # failed calls are not billed
    assert len(ok) == N, f"{model}: {len(ok)} scored rows"
    assert {str(x["complaint_id"]) for x in ok} == set(label), f"{model}: ids differ"
    assert {x["prompt_sha"] for x in ok} == {"1bf48dfa8c2a"}
    y = [label[str(x["complaint_id"])] for x in ok]
    yhat = [x["prediction"] for x in ok]
    tin = sum(x["input_tokens"] for x in ok)
    tout = sum(x["output_tokens"] + (x["thinking_tokens"] or 0) for x in ok)
    cost = (tin * p_in + tout * p_out) / 1e6
    secs = sum(x["elapsed_s"] for x in ok)  # one call at a time, retry waits excluded
    rows.append({"method": f"Method B: {model} (no training, prompt v2)",
                 "labelled_examples": 0, "runs": "1",
                 "accuracy": round(accuracy_score(y, yhat), 4),
                 "macro_f1": round(f1_score(y, yhat, labels=LABELS, average="macro"), 4),
                 "invalid_answers": sum(p == INVALID for p in yhat),
                 "cost_per_1000_usd": round(cost * 1000 / N, 4),
                 "seconds_per_1000": round(secs * 1000 / N, 1)})
    cols = LABELS + ([INVALID] if INVALID in yhat else [])
    cm = pd.DataFrame(confusion_matrix(y, yhat, labels=cols),
                      index=LABELS if INVALID not in yhat else cols, columns=cols)
    cm = cm.loc[LABELS]  # no true label is INVALID
    cm.to_csv(f"results/method_b_confusion_{model}.csv")
    cms[f"Method B: {model}"] = cm

table = pd.DataFrame(rows)
table["invalid_answers"] = table["invalid_answers"].astype("Int64")
table.to_csv("results/results_table.csv", index=False)

# --- markdown --------------------------------------------------------------
def fmt(v, d=4):
    if v is None or (not isinstance(v, str) and pd.isna(v)):
        return "—"
    return v if isinstance(v, str) else f"{v:.{d}f}"


md = ["# Results — four measures for every method",
      "",
      f"Same sealed test set for every row: {N:,} complaints drawn at random",
      "(sha256 0f5fe312…, Sep 2023 – Aug 2026). Method B was run once with the",
      f"frozen prompt v2 (sha256 1bf48dfa8c2a…), temperature 0, on {RUN_DATE}.",
      "Macro-F1 is the unweighted mean of the 11 per-category F1 scores.",
      "",
      f"Cost: LLM rows = recorded tokens × published prices on {RUN_DATE}",
      "(Flash-Lite $0.30 in / $2.50 out per 1M tokens; Flash $0.75 / $3.75;",
      "thinking billed as output). Method A computing cost is close to zero;",
      "its cell shows the one-off cost of labelling that many training",
      f"complaints: labels × {SEC_PER_LABEL:.1f} s (mean of 50 timed complaints) ×",
      "wage ÷ 3,600, at $24.01/hour (main) and $46.79/hour (high), BLS OEWS",
      "May 2025 for banks. Three significant figures: the timing rests on 50",
      "complaints. Break-evens: results/break_even.md.",
      "Time: Method A = prediction time on the test set; Method B = mean API",
      "call time with one call at a time (retry waits excluded). Method A's",
      "one-off training time is in results/method_a_raw.csv.",
      "Source: src/06_results_table.py.",
      "",
      "| Method | Labelled examples | Runs | Accuracy | Macro-F1 | Invalid | Cost per 1,000 (USD) | Seconds per 1,000 |",
      "|---|---|---|---|---|---|---|---|"]
for _, r in table.iterrows():
    inv = "—" if pd.isna(r["invalid_answers"]) else str(int(r["invalid_answers"]))
    sec = r["seconds_per_1000"]
    sec = "—" if sec is None or pd.isna(sec) else (f"{sec:.2f}" if sec < 10 else f"{sec:,.0f}")
    md.append(f"| {r['method']} | {int(r['labelled_examples']):,} | {r['runs']} | "
              f"{fmt(r['accuracy'])} | {fmt(r['macro_f1'])} | {inv} | "
              f"{fmt(r['cost_per_1000_usd'])} | {sec} |")

md += ["", "## Confusion matrices (rows = consumer's label, columns = prediction)",
       "", "Full matrices: results/method_a_confusion.csv,",
       "results/method_b_confusion_<model>.csv, figure results/confusion_matrices.png.",
       "", "Five largest confusions per method:", ""]
for name, cm in cms.items():
    pairs = [(cm.loc[a, b], a, b) for a in cm.index for b in cm.columns if a != b]
    md.append(f"**{name}**")
    md.append("")
    for cnt, a, b in sorted(pairs, reverse=True)[:5]:
        md.append(f"- {cnt} × {a} → {b}")
    md.append("")
open("results/results_table.md", "w").write("\n".join(md))
print("\n".join(md))

# --- figure: one confusion matrix per method ---------------------------------
SHORT = {"Checking or savings account": "Checking/savings",
         "Credit card": "Credit card",
         "Credit reporting or other personal consumer reports": "Credit reporting",
         "Debt collection": "Debt collection",
         "Debt or credit management": "Debt/credit mgmt",
         "Money transfer, virtual currency, or money service": "Money transfer",
         "Mortgage": "Mortgage",
         "Payday loan, title loan, personal loan, or advance loan": "Payday/personal loan",
         "Prepaid card": "Prepaid card",
         "Student loan": "Student loan",
         "Vehicle loan or lease": "Vehicle loan",
         INVALID: "INVALID"}
fig, axes = plt.subplots(1, 3, figsize=(24, 8.5))
for ax, (name, cm) in zip(axes, cms.items()):
    share = cm.div(cm.sum(axis=1), axis=0)  # row share: recall on the diagonal
    ax.imshow(share.values, cmap="Blues", vmin=0, vmax=1)
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            v = cm.iat[i, j]
            if v:
                ax.text(j, i, str(v), ha="center", va="center", fontsize=8,
                        color="white" if share.iat[i, j] > 0.5 else "black")
    ax.set_xticks(range(cm.shape[1]), [SHORT[c] for c in cm.columns],
                  rotation=60, ha="right", fontsize=8)
    ax.set_yticks(range(cm.shape[0]), [SHORT[c] for c in cm.index], fontsize=8)
    ax.set_title(name, fontsize=11)
    ax.set_xlabel("Predicted")
axes[0].set_ylabel("Consumer's label")
fig.suptitle("Confusion matrices on the same 2,000 test complaints "
             "(counts; shading = share of the row)", fontsize=12)
fig.tight_layout()
fig.savefig("results/confusion_matrices.png", dpi=150, bbox_inches="tight")
print("\nSaved results/results_table.csv, results_table.md, "
      "method_b_confusion_*.csv, confusion_matrices.png")
