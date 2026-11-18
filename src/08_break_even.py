"""Break-even: how many labelled examples Method A needs to match each LLM,
and what that labelling costs, expressed as an equivalent LLM volume.

Four comparisons, each computed separately:
  Method A vs Flash-Lite and vs Flash, on accuracy and on macro-F1.

Break-even size = the first measured training size at which Method A's score
reaches the LLM's score and stays at or above it at every larger size.
  - Primary answer: the measured bracket (last size below, first size at or
    above).
  - Estimate: log-linear interpolation between the two bracketing points,
    N* = N1 * (N2/N1) ** ((target - s1) / (s2 - s1)). It is labelled as
    interpolated everywhere it appears.
  - Repeat runs (three draws at 100, 500 and 2,000): the min-max of the
    individual runs at each bracket point is reported next to the mean.
    If the crossing sits closer to the lower bracket's mean than half that
    point's run-to-run range, it is inside the noise there: the answer is
    "just above <lower size>" and the interpolated figure is not quoted.
    If any run at the upper bracket falls below the LLM, the crossing is
    marginal: it reads "around <upper size>", not "by <upper size>".
  - If no measured size reaches the LLM, that is reported as a finding.

Labelling cost for N labels = N x seconds per complaint x wage / 3,600
  seconds: 46.0 s mean (main), 25.9 s median (sensitivity), measured on 50
           complaints (labelling/round2_timing_results.csv)
  wage:    $24.01 (main) and $46.79 (high), BLS OEWS May 2025, NAICS 5220A1
           (notes/evidence/bls_wages_2026-11-17.md)
Equivalent LLM volume = labelling cost / (LLM cost per 1,000) x 1,000, using
the LLM the crossing is measured against.

Every figure is kept at full precision in the calculation and rounded to
three significant figures only when reported (results/break_even.md); the
CSV keeps full precision.

Reads only saved outputs: results/learning_curve.csv, results/method_a_raw.csv,
results/method_b/test_<model>_v2.jsonl, labelling/round2_timing_results.csv,
data/splits/train_pool.parquet (category shares), data/splits/test_set.parquet.
Output: results/break_even.csv, results/break_even.md
"""
import json
import math

import pandas as pd
from sklearn.metrics import accuracy_score, f1_score

WAGES = {"main": 24.01, "high": 46.79}  # USD per hour
PRICES = {"gemini-3.5-flash-lite": (0.30, 2.50),  # USD per 1M tokens, 16 Nov 2026
          "gemini-3.8-flash": (0.75, 3.75)}
NAMES = {"gemini-3.5-flash-lite": "Flash-Lite", "gemini-3.8-flash": "Flash"}
N_CATS = 11


def sig3(x):
    """Round to three significant figures for reporting."""
    if x == 0:
        return 0
    return round(x, 2 - int(math.floor(math.log10(abs(x)))))


def num(x):
    v = sig3(x)
    if abs(v) >= 100:
        return f"{v:,.0f}"
    decimals = 2 - int(math.floor(math.log10(abs(v)))) if v else 0
    return f"{v:.{decimals}f}"


def usd(x):
    return "$" + num(x)


# --- labelling time ---------------------------------------------------------
timing = pd.read_csv("labelling/round2_timing_results.csv")
assert len(timing) == 50
SEC_MEAN = timing["seconds"].mean()
SEC_MEDIAN = timing["seconds"].median()


def label_cost(n, wage, sec=SEC_MEAN):
    return n * sec * wage / 3600


# --- LLM scores and cost per 1,000, recomputed from the saved answers ----------
test = pd.read_parquet("data/splits/test_set.parquet")
truth = dict(zip(test["complaint_id"].astype(str), test["product"]))
LABELS = sorted(test["product"].unique())
llm = {}
for model, (p_in, p_out) in PRICES.items():
    ok = [r for r in map(json.loads, open(f"results/method_b/test_{model}_v2.jsonl"))
          if r.get("error") is None]
    assert len(ok) == len(test)
    y = [truth[str(r["complaint_id"])] for r in ok]
    yhat = [r["prediction"] for r in ok]
    cost = (sum(r["input_tokens"] for r in ok) * p_in
            + sum(r["output_tokens"] + (r["thinking_tokens"] or 0) for r in ok) * p_out) / 1e6
    llm[model] = {"accuracy": accuracy_score(y, yhat),
                  "macro_f1": f1_score(y, yhat, labels=LABELS, average="macro"),
                  "cost_per_1000": cost * 1000 / len(ok)}

# --- Method A learning curve ------------------------------------------------
curve = pd.read_csv("results/learning_curve.csv").sort_values("n")
raw = pd.read_csv("results/method_a_raw.csv")
curve_cols = {"accuracy": "accuracy_mean", "macro_f1": "macro_f1_mean"}

# Rarest category in the training pool (Method A's draws are random from it).
share = pd.read_parquet("data/splits/train_pool.parquet",
                        columns=["product"])["product"].value_counts(normalize=True)
RAREST, RAREST_SHARE = share.index[-1], share.iloc[-1]

rows = []
for measure in ("accuracy", "macro_f1"):
    for model in PRICES:
        target = llm[model][measure]
        ns = curve["n"].tolist()
        s = curve[curve_cols[measure]].tolist()
        # first size at or above target that stays at or above at every larger size
        cross = next((i for i in range(len(ns)) if all(v >= target for v in s[i:])), None)
        row = {"measure": measure, "llm": model, "llm_score": target,
               "llm_cost_per_1000": llm[model]["cost_per_1000"],
               "method_a_best": max(s), "method_a_at_largest": s[-1],
               "largest_n": ns[-1]}
        if cross is None or cross == 0:
            row.update(crosses=False if cross is None else True)
            if cross == 0:
                raise SystemExit(f"{measure} vs {model}: already above at smallest size")
            rows.append(row)
            continue
        n1, n2, s1, s2 = ns[cross - 1], ns[cross], s[cross - 1], s[cross]
        n_star = n1 * (n2 / n1) ** ((target - s1) / (s2 - s1))
        # per-run check: how many individual runs at each bracket point sit on
        # the expected side of the target
        r1 = raw.loc[raw["n"] == n1, measure]
        r2 = raw.loc[raw["n"] == n2, measure]
        in_noise = (target - s1) < (r1.max() - r1.min()) / 2
        marginal = bool((r2 < target).any())
        row.update(crosses=True, n_low=n1, n_high=n2, score_low=s1, score_high=s2,
                   n_interp=n_star,
                   runs_low_min=r1.min(), runs_low_max=r1.max(), runs_low_n=len(r1),
                   runs_high_min=r2.min(), runs_high_max=r2.max(), runs_high_n=len(r2),
                   runs_low_below=f"{(r1 < target).sum()}/{len(r1)}",
                   runs_high_at_or_above=f"{(r2 >= target).sum()}/{len(r2)}",
                   in_noise_at_low=in_noise, marginal_at_high=marginal)
        for tag, n in (("low", n1), ("high_n", n2), ("interp", n_star)):
            row[f"per_category_{tag}"] = n / N_CATS
            row[f"rarest_{tag}"] = n * RAREST_SHARE
            for w, wage in WAGES.items():
                c = label_cost(n, wage)
                row[f"cost_{w}_{tag}"] = c
                row[f"volume_{w}_{tag}"] = c / llm[model]["cost_per_1000"] * 1000
                c_med = label_cost(n, wage, SEC_MEDIAN)
                row[f"cost_{w}_{tag}_median_time"] = c_med
        rows.append(row)

out = pd.DataFrame(rows)
for c in ("runs_low_n", "runs_high_n"):
    out[c] = out[c].astype("Int64")
out.to_csv("results/break_even.csv", index=False)

# --- report -----------------------------------------------------------------
_mf_lite = out[(out.measure == "macro_f1") & (out.llm == "gemini-3.5-flash-lite")].iloc[0]
_mf_flash = out[(out.measure == "macro_f1") & (out.llm == "gemini-3.8-flash")].iloc[0]
assert _mf_lite.crosses and not _mf_flash.crosses
HEADLINE = (
    f"To match even the cheap LLM on macro-F1 (every category weighted equally, so the rare "
    f"ones count), Method A needs {_mf_lite.n_low:,.0f}–{_mf_lite.n_high:,.0f} labels. Labelling "
    f"{_mf_lite.n_high:,.0f} complaints costs about {usd(_mf_lite.cost_main_high_n)} at $24.01/hour: "
    f"the same money would route about {num(_mf_lite.volume_main_high_n / 1e6)} million complaints "
    f"through Flash-Lite. Against the capable LLM (Flash), Method A's point estimate stays below at "
    f"every size measured up to {_mf_flash.largest_n:,.0f} labels: its macro-F1 flattens at "
    f"{_mf_flash.method_a_at_largest:.4f}, against Flash's {_mf_flash.llm_score:.4f}. The paired "
    "bootstrap (results/bootstrap.md) finds that gap suggestive rather than established.")
M = {"accuracy": "Accuracy", "macro_f1": "Macro-F1"}
md = ["# Break-even: labels Method A needs to match each LLM",
      "",
      "Source: src/08_break_even.py (reads saved outputs only). Same sealed",
      "2,000-complaint test set for every score.",
      "",
      "**How to read this.** The break-even size is the first measured training",
      "size at which Method A reaches the LLM's score and stays there at every",
      "larger size. The **measured bracket** is the primary answer. The",
      "**interpolated** figure is a log-linear estimate between the two bracketing",
      "points, not a measurement.",
      "",
      f"**Uncertainty.** Every cost figure rests on a {SEC_MEAN:.1f}-second mean",
      "measured over 50 complaints, so figures are rounded to three significant",
      "figures. The band from the median time at the main wage to the mean time",
      f"at the high wage ({usd(label_cost(1000, WAGES['main'], SEC_MEDIAN))}–"
      f"{usd(label_cost(1000, WAGES['high']))} per 1,000 labels) is a better guide",
      "to the real range than any single point estimate.",
      "",
      "Inputs:",
      f"- Labelling time: {SEC_MEAN:.1f} s mean per complaint (median {SEC_MEDIAN:.1f} s), 50 complaints.",
      f"- Wage: ${WAGES['main']:.2f}/hour main (BLS, Customer Service Representatives in banks),",
      f"  ${WAGES['high']:.2f}/hour high (Compliance Officers in banks); wages only, no benefits.",
      f"- Labelling cost per 1,000 labels: {usd(label_cost(1000, WAGES['main']))} main, "
      f"{usd(label_cost(1000, WAGES['high']))} high.",
      "- LLM cost per 1,000 complaints routed: "
      + ", ".join(f"{NAMES[m]} ${llm[m]['cost_per_1000']:.3g}" for m in PRICES) + ".",
      f"- Rarest category in the training pool: {RAREST} ({RAREST_SHARE:.2%} of complaints).",
      "",
      "## Headline",
      "",
      HEADLINE,
      "",
      "## 1. The four break-evens",
      "",
      "| Measure | LLM (score) | Measured bracket (primary) | Read as | Interpolated estimate | Individual runs (min–max) |",
      "|---|---|---|---|---|---|"]


def runs_txt(lo, hi, n_runs, size):
    return (f"{size:,.0f}: {lo:.4f}–{hi:.4f} ({n_runs} runs)" if n_runs > 1
            else f"{size:,.0f}: 1 run")


def read_as(r):
    if r.in_noise_at_low:
        return f"just above {r.n_low:,.0f} labels"
    if r.marginal_at_high:
        return f"around {r.n_high:,.0f} labels, not 'by {r.n_high:,.0f}'"
    return f"between {r.n_low:,.0f} and {r.n_high:,.0f} labels"


for r in out.itertuples():
    llm_txt = f"{NAMES[r.llm]} ({r.llm_score:.4f})"
    if r.crosses:
        interp = ("not quoted: inside run-to-run noise" if r.in_noise_at_low
                  else f"about {num(r.n_interp)} labels (interpolated)")
        md.append(f"| {M[r.measure]} | {llm_txt} | between {r.n_low:,.0f} ({r.score_low:.4f}) "
                  f"and {r.n_high:,.0f} ({r.score_high:.4f}) labels | **{read_as(r)}** | {interp} | "
                  f"{runs_txt(r.runs_low_min, r.runs_low_max, r.runs_low_n, r.n_low)}; "
                  f"{runs_txt(r.runs_high_min, r.runs_high_max, r.runs_high_n, r.n_high)} |")
    else:
        md.append(f"| {M[r.measure]} | {llm_txt} | **no crossing up to {r.largest_n:,.0f} labels** "
                  f"(Method A best {r.method_a_best:.4f}) | not matched (point estimate; see bootstrap) | none | — |")

md.append("")
for r in out[out["crosses"].astype(bool)].itertuples():
    if r.in_noise_at_low:
        md += [f"**{M[r.measure]} vs {NAMES[r.llm]}: just above {r.n_low:,.0f}.** {NAMES[r.llm]}'s "
               f"{r.llm_score:.4f} is {r.llm_score - r.score_low:.4f} above Method A's mean at {r.n_low:,.0f}, "
               f"less than half the spread of the {r.runs_low_n} runs there ({r.runs_low_min:.4f}–"
               f"{r.runs_low_max:.4f}). All {r.runs_low_n} runs are below and all {r.runs_high_n} at "
               f"{r.n_high:,.0f} are above, so the bracket holds, but no point inside it can be pinned "
               f"down; a log-linear interpolation (about {num(r.n_interp)}) would imply precision the "
               "data do not have.", ""]
    if r.marginal_at_high:
        md += [f"**{M[r.measure]} vs {NAMES[r.llm]}: around {r.n_high:,.0f}, not by {r.n_high:,.0f}.** "
               f"The mean at {r.n_high:,.0f} ({r.score_high:.4f}) exceeds {NAMES[r.llm]} "
               f"({r.llm_score:.4f}), but {int(r.runs_high_n) - int(r.runs_high_at_or_above.split('/')[0])} "
               f"of {r.runs_high_n} draws did not (lowest {r.runs_high_min:.4f}). A bank labelling "
               f"{r.n_high:,.0f} complaints can expect to match {NAMES[r.llm]} on accuracy, not to be "
               "sure of it.", ""]

flat = out[~out["crosses"].astype(bool)]
if md[-1] == "":
    md.pop()

for r in flat.itertuples():
    s50 = curve.loc[curve["n"] == 50000, curve_cols[r.measure]].iloc[0]
    md += ["",
           f"**Finding — {M[r.measure]} vs {NAMES[r.llm]}.** On {M[r.measure]} Method A's point",
           f"estimate stays below the capable LLM at every size measured. Method A scores {s50:.4f} at",
           f"50,000 labels and {r.method_a_at_largest:.4f} at 100,000, a gain of",
           f"{r.method_a_at_largest - s50:+.4f} for twice the labels, while {NAMES[r.llm]} scores",
           f"{r.llm_score:.4f}. The curve has flattened {r.llm_score - r.method_a_at_largest:.4f} below the",
           "LLM: more labels of the same kind are not closing the measured gap. The paired",
           "bootstrap (results/bootstrap.md) finds the gap itself suggestive rather than",
           "established: the 95% interval on the difference marginally includes zero."]

md += ["",
       "## 2. Break-even as labelling cost and equivalent LLM volume",
       "",
       "Labelling cost for N labels = N × seconds × wage ÷ 3,600. Equivalent volume =",
       "that cost ÷ (LLM cost per 1,000) × 1,000: the number of complaints the same",
       "money would route through the LLM the crossing is measured against.",
       ""]
for r in out[out["crosses"].astype(bool)].itertuples():
    md += [f"### {M[r.measure]} vs {NAMES[r.llm]} (${r.llm_cost_per_1000:.3g} per 1,000 routed)",
           "",
           "| Labels | Basis | Per category (average) | Rarest category | Labelling cost, $24.01 | Same money routes | Labelling cost, $46.79 | Same money routes |",
           "|---|---|---|---|---|---|---|---|"]
    for tag, n, basis in (("low", r.n_low, "bracket, lower"),
                          ("high_n", r.n_high, "bracket, upper"),
                          ("interp", r.n_interp, "**interpolated**")):
        if tag == "interp" and r.in_noise_at_low:
            continue  # inside run-to-run noise: no interpolated figure quoted
        g = r._asdict()
        md.append(f"| {num(n)} | {basis} | {num(g[f'per_category_{tag}'])} | "
                  f"{num(g[f'rarest_{tag}'])} | {usd(g[f'cost_main_{tag}'])} | "
                  f"{num(g[f'volume_main_{tag}'])} complaints | {usd(g[f'cost_high_{tag}'])} | "
                  f"{num(g[f'volume_high_{tag}'])} complaints |")
    md.append("")

_acc = out[out.measure == "accuracy"].set_index("llm")
_ratio = llm["gemini-3.8-flash"]["cost_per_1000"] / llm["gemini-3.5-flash-lite"]["cost_per_1000"]
md += [f"The two accuracy crossings give almost the same volume at their upper brackets "
       f"(about {num(_acc.loc['gemini-3.5-flash-lite', 'volume_main_high_n'])} and "
       f"{num(_acc.loc['gemini-3.8-flash', 'volume_main_high_n'])}). This is a coincidence of the "
       f"measured sizes, not a finding: Flash costs {_ratio:.2f} times Flash-Lite per complaint, "
       f"and the upper brackets differ by a factor of "
       f"{_acc.loc['gemini-3.8-flash', 'n_high'] / _acc.loc['gemini-3.5-flash-lite', 'n_high']:.0f} "
       "(2,000 vs 500 labels), so the two cancel.",
       "",
       "Per category = labels ÷ 11, an average only: the data are imbalanced.",
       f"Rarest category = labels × {RAREST_SHARE:.2%} (its share of the training pool): the expected number of {RAREST}",
       "complaints in a random draw of that size from the training pool.",
       "",
       "## 3. In words",
       ""]
for r in out.itertuples():
    if r.crosses:
        where = (f"just above {r.n_low:,.0f} labels" if r.in_noise_at_low else
                 f"around {r.n_high:,.0f} labels (bracket {r.n_low:,.0f}–{r.n_high:,.0f}; "
                 f"{int(r.runs_high_n) - int(r.runs_high_at_or_above.split('/')[0])} of "
                 f"{r.runs_high_n} draws at {r.n_high:,.0f} fell short)" if r.marginal_at_high else
                 f"between {r.n_low:,.0f} and {r.n_high:,.0f} labels (about {num(r.n_interp)} interpolated)")
        if r.in_noise_at_low:
            money = (f"Labelling {r.n_low:,.0f}–{r.n_high:,.0f} complaints costs about "
                     f"{usd(r.cost_main_low)}–{usd(r.cost_main_high_n)} at $24.01/hour, the same as routing "
                     f"about {num(r.volume_main_low)}–{num(r.volume_main_high_n)} complaints through "
                     f"{NAMES[r.llm]} ({usd(r.cost_high_low)}–{usd(r.cost_high_high_n)} and "
                     f"{num(r.volume_high_low)}–{num(r.volume_high_high_n)} at $46.79/hour).")
        else:
            money = (f"Labelling {r.n_high:,.0f} complaints costs about {usd(r.cost_main_high_n)} at "
                     f"$24.01/hour, the same as routing about {num(r.volume_main_high_n)} complaints "
                     f"through {NAMES[r.llm]} (about {usd(r.cost_high_high_n)} and "
                     f"{num(r.volume_high_high_n)} at $46.79/hour).")
        md.append(f"- **{M[r.measure]} vs {NAMES[r.llm]}:** Method A catches up {where}. {money}")
    else:
        md.append(f"- **{M[r.measure]} vs {NAMES[r.llm]}:** no break-even. Method A's curve flattens at "
                  f"{r.method_a_at_largest:.4f}, below {NAMES[r.llm]}'s {r.llm_score:.4f}, at every size up to "
                  f"{r.largest_n:,.0f} labels (point estimate; the gap is suggestive rather than "
                  "established, see results/bootstrap.md).")
open("results/break_even.md", "w").write("\n".join(md) + "\n")
print("\n".join(md))
