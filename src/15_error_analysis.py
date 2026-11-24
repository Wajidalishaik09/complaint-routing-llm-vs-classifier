"""Error analysis, final step: unblind the 203 verdicts and split by method.

Run only after the corrections and the human audit were committed (notes/
decisions.md, 23 Nov 2026; audit in 6c3b868).

Inputs
  errors/error_review_results.csv   203 verdicts: queue items 1-20 by hand,
                                    21-203 Gemini-assisted
  errors/audit/error_audit_results.csv  45 hand verdicts on a random sample of
                                    the Gemini-assisted items
  errors/key/queue_key.csv          item -> method(s) whose label it is
  results/results_table.csv         accuracy per method (for the estimate)

Counting: the sample was drawn per method (90 Flash, 90 Flash-Lite, 60
Method A); an item whose label came from two methods counts once for each,
so each method's shares are over its own sampled disagreements.

Main figures use the verdicts as recorded. A sensitivity replaces the 45
audited Gemini-assisted verdicts with the hand verdicts.

Accuracy estimate (brief: "estimate by how much"): for each method, the
share of its sampled disagreements judged "consumer's label was wrong" is
applied to all its disagreements on the test set. Lower bound counts only
those as correct; upper bound also counts "genuinely two products".

Output: results/error_analysis.csv, results/error_analysis.md
"""
import numpy as np
import pandas as pd

V = ["model_wrong", "consumer_wrong", "two_products", "doesnt_fit"]
NAMES = {"model_wrong": "Model was wrong", "consumer_wrong": "Consumer's label was wrong",
         "two_products": "Genuinely two products", "doesnt_fit": "Doesn't fit (insufficient information)"}
METHODS = {"method_a_100k": "Method A (100,000)", "gemini-3.8-flash": "Flash",
           "gemini-3.5-flash-lite": "Flash-Lite"}
POOL = {"method_a_100k": 263, "gemini-3.8-flash": 337, "gemini-3.5-flash-lite": 479}  # errors/sample_log.txt
N_TEST = 2000

rev = pd.read_csv("errors/error_review_results.csv")
aud = pd.read_csv("errors/audit/error_audit_results.csv")
key = pd.read_csv("errors/key/queue_key.csv")
assert len(rev) == 203 and len(aud) == 45 and len(key) == 203
d = rev.merge(key[["item", "methods"]], on="item", validate="one_to_one")
d["mode"] = np.where(d["order"] <= 20, "hand", "gemini_assisted")
d = d.merge(aud[["item", "verdict"]].rename(columns={"verdict": "hand_audit"}), on="item", how="left")
d["verdict_sens"] = d["hand_audit"].fillna(d["verdict"])
assert d.loc[d["hand_audit"].notna(), "mode"].eq("gemini_assisted").all()

acc = pd.read_csv("results/results_table.csv")
ACC = {"method_a_100k": acc.loc[(acc["method"].str.startswith("Method A")) &
                                 (acc["labelled_examples"] == 100000), "accuracy"].iloc[0],
       "gemini-3.8-flash": acc.loc[acc["method"].str.contains("3.8-flash"), "accuracy"].iloc[0],
       "gemini-3.5-flash-lite": acc.loc[acc["method"].str.contains("3.5-flash-lite"), "accuracy"].iloc[0]}


def wilson(k, n, z=1.96):
    p = k / n
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return c - h, c + h


def member(m):
    return d["methods"].str.split("+").apply(lambda s: m in s)


groups = {m: member(m) for m in METHODS}
groups["llm_any"] = member("gemini-3.8-flash") | member("gemini-3.5-flash-lite")
groups["classifier"] = groups["method_a_100k"]
LABEL = dict(METHODS, llm_any="LLM-sourced (Flash or Flash-Lite, unique items)",
             classifier="Classifier-sourced (Method A)")

rows = []
for g in ["classifier", "llm_any", "gemini-3.8-flash", "gemini-3.5-flash-lite"]:
    for col, basis in (("verdict", "as recorded"), ("verdict_sens", "45 audited items replaced by hand verdicts")):
        sub = d.loc[groups[g], col]
        for v in V:
            k, n = int((sub == v).sum()), len(sub)
            lo, hi = wilson(k, n)
            rows.append({"group": LABEL[g], "basis": basis, "verdict": v, "count": k, "n": n,
                         "share": k / n, "ci_low": lo, "ci_high": hi})
# all items
for col, basis in (("verdict", "as recorded"), ("verdict_sens", "45 audited items replaced by hand verdicts")):
    for v in V:
        k, n = int((d[col] == v).sum()), len(d)
        lo, hi = wilson(k, n)
        rows.append({"group": "All 203 items", "basis": basis, "verdict": v, "count": k, "n": n,
                     "share": k / n, "ci_low": lo, "ci_high": hi})
tab = pd.DataFrame(rows)

# accuracy estimate per method
est = []
for m in METHODS:
    sub = d.loc[groups[m], "verdict"]
    p_cw, p_tp = (sub == "consumer_wrong").mean(), (sub == "two_products").mean()
    est.append({"method": METHODS[m], "measured_accuracy": ACC[m], "disagreements_on_test": POOL[m],
                "sampled": len(sub), "share_consumer_wrong": p_cw, "share_two_products": p_tp,
                "adjusted_low": ACC[m] + p_cw * POOL[m] / N_TEST,
                "adjusted_high": ACC[m] + (p_cw + p_tp) * POOL[m] / N_TEST})
est = pd.DataFrame(est)

# audit: agreement, kappa, and the self-favouring check on LLM-sourced audited items
a = d[d["hand_audit"].notna()].copy()
agree = (a["verdict"] == a["hand_audit"]).mean()
po = agree
pe = sum((a["verdict"] == v).mean() * (a["hand_audit"] == v).mean() for v in V)
kappa = (po - pe) / (1 - pe)
a_llm = a[groups["llm_any"][a.index]]
a_cls = a[groups["classifier"][a.index]]

out = pd.concat([tab.assign(table="verdict_shares"),
                 est.assign(table="accuracy_estimate")], ignore_index=True)
out.to_csv("results/error_analysis.csv", index=False)


def pct(x):
    return f"{x * 100:.1f}%"


md = ["# Error analysis: verdicts by method (unblinded)",
      "",
      "Source: src/15_error_analysis.py. 203 queue items: items 1–20 adjudicated by hand",
      "(21 Nov 2026), items 21–203 adjudicated with help from Gemini (23 Nov 2026), which is",
      "Method B in this project (see notes/decisions.md, 23 Nov). 45 of the Gemini-assisted",
      "items were re-adjudicated by hand as an audit (results/error_analysis_audit.md).",
      "An item whose label came from two methods counts once for each. Intervals are",
      "95% Wilson intervals.",
      "",
      f"Mode: {int((d['mode'] == 'hand').sum())} hand, {int((d['mode'] == 'gemini_assisted').sum())} Gemini-assisted.",
      "",
      "## Shares by source (verdicts as recorded)",
      "",
      "| Group | n | " + " | ".join(NAMES[v] for v in V) + " |",
      "|---|---|" + "---|" * len(V)]
order = ["All 203 items", LABEL["classifier"], LABEL["llm_any"], "Flash", "Flash-Lite"]
for g in order:
    t = tab[(tab["group"] == g) & (tab["basis"] == "as recorded")].set_index("verdict")
    cells = [f"{int(t.loc[v, 'count'])} ({pct(t.loc[v, 'share'])}; {pct(t.loc[v, 'ci_low'])}–{pct(t.loc[v, 'ci_high'])})" for v in V]
    md.append(f"| {g} | {int(t['n'].iloc[0])} | " + " | ".join(cells) + " |")
md += ["", "## Sensitivity: the 45 audited items replaced by the hand verdicts", "",
       "| Group | n | " + " | ".join(NAMES[v] for v in V) + " |",
       "|---|---|" + "---|" * len(V)]
for g in order:
    t = tab[(tab["group"] == g) & (tab["basis"] != "as recorded")].set_index("verdict")
    md.append(f"| {g} | {int(t['n'].iloc[0])} | " + " | ".join(f"{int(t.loc[v, 'count'])} ({pct(t.loc[v, 'share'])})" for v in V) + " |")
md += ["", "## How far measured accuracy may understate each method", "",
       "Share of the method's sampled disagreements judged \"consumer's label was wrong\" (low)",
       "or that plus \"genuinely two products\" (high), applied to all its test disagreements.", "",
       "| Method | Measured accuracy | Test disagreements | Sampled | Consumer wrong | Two products | Adjusted accuracy (low – high) |",
       "|---|---|---|---|---|---|---|"]
for r in est.itertuples():
    md.append(f"| {r.method} | {r.measured_accuracy:.4f} | {r.disagreements_on_test} | {r.sampled} | "
              f"{pct(r.share_consumer_wrong)} | {pct(r.share_two_products)} | "
              f"{r.adjusted_low:.3f} – {r.adjusted_high:.3f} |")
md += ["", "## Audit, unblinded", "",
       f"Agreement {int((a['verdict'] == a['hand_audit']).sum())}/45 ({pct(agree)}); Cohen's kappa {kappa:.2f}.",
       "",
       "\"Model was wrong\" chosen, Gemini-assisted vs hand, on the same audited items:",
       "",
       "| Audited items | n | Gemini-assisted | Hand |",
       "|---|---|---|---|",
       f"| All | {len(a)} | {int((a['verdict'] == 'model_wrong').sum())} | {int((a['hand_audit'] == 'model_wrong').sum())} |",
       f"| LLM-sourced | {len(a_llm)} | {int((a_llm['verdict'] == 'model_wrong').sum())} | {int((a_llm['hand_audit'] == 'model_wrong').sum())} |",
       f"| Classifier-sourced | {len(a_cls)} | {int((a_cls['verdict'] == 'model_wrong').sum())} | {int((a_cls['hand_audit'] == 'model_wrong').sum())} |",
       ""]
open("results/error_analysis.md", "w").write("\n".join(md))
print("\n".join(md))
