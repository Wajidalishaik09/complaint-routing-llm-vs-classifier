"""Decision chart (macro-F1) and its companion accuracy chart.

Brief ("The decision chart"): "Combine the learning curve and the costs in one
chart. Plot test macro-F1 against the number of labelled examples for Method A
(and C), and draw the two LLM results as horizontal lines. Mark the point where
Method A reaches each LLM's score."

results/decision_chart.{png,svg}  - the brief's chart, macro-F1.
results/accuracy_chart.{png,svg}  - companion with the same layout and the
    same two LLM lines, accuracy on the y-axis, plus the majority-class
    baseline (always "Credit reporting", 0.7185) as a grey dotted line.
    The Flash gap on the macro-F1 chart is labelled with its paired-bootstrap
    95% interval (results/bootstrap.csv): suggestive, not established.

Both charts:
- Method A: mean test score at each training size; the three smallest sizes
  show the lowest-highest of their three draws as bars.
- LLMs: horizontal dashed lines at their test score (frozen prompt v2),
  labelled with their cost per 1,000 complaints routed.
- Top axis: the one-off labelling cost of each training size (46.0 s x
  $24.01/hour / 3,600, three significant figures). Same quantity as the bottom
  axis, so it is a second scale for the x-axis, not a second y-axis.
- Crossing points come from results/break_even.csv (src/08_break_even.py):
  measured bracket shaded; interpolated estimate (where quoted) as a hollow
  circle labelled as interpolated; crossings inside run-to-run noise or
  marginal at the upper bracket are marked as such.
Method C was not run.

Reads: results/learning_curve.csv, results/method_a_raw.csv,
       results/break_even.csv, results/bootstrap.csv,
       labelling/round2_timing_results.csv
"""
import math

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from matplotlib.ticker import FixedLocator, NullLocator

WAGE = 24.01
INK, INK2, MUTED, GRID, SURFACE = "#1d232b", "#4a5562", "#8a95a1", "#e6e8eb", "#fcfcfb"
C_A, C_LITE, C_FLASH = "#2a78d6", "#1baf7a", "#eb6834"  # validated categorical slots 1,3,2
LITE, FLASH = "gemini-3.5-flash-lite", "gemini-3.8-flash"
TICKS = [100, 500, 2_000, 10_000, 20_000, 30_000, 50_000, 100_000]
XLIM = (70, 230_000)

curve = pd.read_csv("results/learning_curve.csv").sort_values("n").set_index("n")
raw = pd.read_csv("results/method_a_raw.csv")
be_all = pd.read_csv("results/break_even.csv")
sec = pd.read_csv("labelling/round2_timing_results.csv")["seconds"].mean()

plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10,
                     "text.parse_math": False,  # "$" is a currency sign here
                     "axes.edgecolor": MUTED, "axes.labelcolor": INK2,
                     "xtick.color": INK2, "ytick.color": INK2})
TXT = dict(fontsize=9.5, color=INK)
LEADER = dict(arrowstyle="-", color=INK2, lw=1)


def sig3(x):
    return round(x, 2 - int(math.floor(math.log10(abs(x)))))


def usd(x):
    v = sig3(x)
    if v >= 1000:
        return f"${v / 1000:,.3g}k"
    return f"${v:,.3g}" if v < 100 else f"${v:,.0f}"


def millions(x):
    return f"{sig3(x) / 1e6:.3g}"


def base_chart(measure, ylim, ylabel, title, footer_extra=""):
    be = be_all[be_all["measure"] == measure].set_index("llm")
    stats = raw.groupby("n")[measure].agg(["min", "max", "mean"])
    fig, ax = plt.subplots(figsize=(11, 6.6), facecolor=SURFACE)
    ax.set_facecolor(SURFACE)
    ax.set_xscale("log")
    ax.set_xlim(*XLIM)
    ax.set_ylim(*ylim)
    ax.grid(axis="y", color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for llm, color in ((FLASH, C_FLASH), (LITE, C_LITE)):
        ax.axhline(be.loc[llm, "llm_score"], color=color, lw=2, ls=(0, (6, 3)), zorder=2)
    # Method A with lowest-highest of the draws (one draw at the larger sizes)
    ns = stats.index.to_numpy()
    ys = stats["mean"].to_numpy()
    ax.errorbar(ns, ys, yerr=[ys - stats["min"].to_numpy(), stats["max"].to_numpy() - ys],
                color=C_A, lw=2, marker="o", ms=7, mfc=C_A, mec=SURFACE, mew=2,
                capsize=4, elinewidth=1.2, zorder=4)
    ax.xaxis.set_major_locator(FixedLocator(TICKS))
    ax.xaxis.set_minor_locator(NullLocator())
    ax.set_xticklabels([f"{t:,}" for t in TICKS])
    ax.set_xlabel("Labelled training examples for Method A (log scale)")
    ax.set_ylabel(ylabel)
    top = ax.secondary_xaxis("top")
    top.xaxis.set_major_locator(FixedLocator(TICKS))
    top.xaxis.set_minor_locator(NullLocator())
    top.set_xticklabels([usd(t * sec * WAGE / 3600) for t in TICKS])
    top.set_xlabel(f"One-off labelling cost at {sec:.1f} s per complaint × ${WAGE:.2f}/hour",
                   color=INK2)
    top.spines["top"].set_color(MUTED)
    fig.suptitle(title, x=0.06, ha="left", fontsize=13, color=INK, fontweight="bold", y=0.985)
    fig.text(0.06, 0.012,
             "Same sealed 2,000-complaint test set (Sep 2023 – Aug 2026) for every point. LLM cost: "
             "recorded tokens × published prices, 16 Nov 2026. Labelling time measured on 50 complaints;\n"
             "costs are rounded to three significant figures and carry that uncertainty "
             "(range $173–$598 per 1,000 labels across median/mean time and $24.01/$46.79 wages). "
             f"Source: src/09_decision_chart.py.{footer_extra}",
             fontsize=8, color=MUTED, ha="left")
    return fig, ax, be, stats


def llm_label(ax, row, name, x, y, ha):
    ax.text(x, y, f"{name}: {row['llm_score']:.3f}, no labels, "
            f"${row['llm_cost_per_1000']:.2f} per 1,000 routed", ha=ha, **TXT)


def save(fig, stem):
    fig.tight_layout(rect=(0, 0.045, 1, 0.97))
    for ext in ("png", "svg"):
        fig.savefig(f"results/{stem}.{ext}", dpi=180, facecolor=SURFACE, bbox_inches="tight")
    plt.close(fig)
    print(f"Saved results/{stem}.png and .svg")


# --- 1. Decision chart: macro-F1 -------------------------------------------------
fig, ax, be, stats = base_chart(
    "macro_f1", (0.15, 0.80), "Test macro-F1 (11 categories weighted equally)",
    "Decision chart: labels Method A needs to match each LLM on macro-F1")
lite, flash = be.loc[LITE], be.loc[FLASH]
assert bool(lite["crosses"]) and not bool(flash["crosses"])
llm_label(ax, flash, "gemini-3.8-flash (capable)", 72, flash["llm_score"] + 0.008, "left")
llm_label(ax, lite, "gemini-3.5-flash-lite (cheap)", 72, lite["llm_score"] - 0.022, "left")
ax.text(115, 0.45, "Method A: TF-IDF + logistic regression\n(bars: lowest–highest of 3 draws)", **TXT)

# Flash-Lite: bracket shaded, interpolation hollow
ax.axvspan(lite["n_low"], lite["n_high"], color=C_LITE, alpha=0.12, lw=0, zorder=1)
ax.plot(lite["n_interp"], lite["llm_score"], marker="o", ms=11, mfc="none", mec=INK, mew=1.6, zorder=5)
ax.annotate(f"Reaches Flash-Lite between {lite['n_low']:,.0f} and {lite['n_high']:,.0f} labels\n"
            f"(about {sig3(lite['n_interp']):,.0f} interpolated)\n"
            f"labelling ≈ {usd(lite['cost_main_low'])}–{usd(lite['cost_main_high_n'])}, the cost of routing\n"
            f"≈ {millions(lite['volume_main_low'])}–{millions(lite['volume_main_high_n'])} "
            "million complaints through Flash-Lite",
            xy=(lite["n_interp"], lite["llm_score"]), xytext=(1_300, 0.36), ha="left",
            arrowprops=dict(LEADER, shrinkB=7), **TXT)

# Flash: not reached as a point estimate. The bootstrap (src/12_bootstrap.py)
# says the gap is suggestive, not established, so the arrow is dashed and
# labelled with its 95% interval rather than asserted as a gap.
boot = pd.read_csv("results/bootstrap.csv")
d = boot[(boot["measure"] == "macro_f1_all_11")
         & (boot["quantity"] == "Flash minus Method A (100,000)")].iloc[0]
y100 = flash["method_a_at_largest"]
y50 = curve.loc[50_000, "macro_f1_mean"]
ax.annotate("", xy=(100_000, flash["llm_score"] - 0.003), xytext=(100_000, y100 + 0.005),
            arrowprops=dict(arrowstyle="<->", color=C_FLASH, lw=1.4, ls=(0, (2, 1.5))))
ax.text(90_000, (flash["llm_score"] + y100) / 2,
        f"gap {d['point']:.3f} (95% CI {d['ci_low']:+.3f} to {d['ci_high']:+.3f})".replace("-", "\u2212"),
        va="center", ha="right", fontsize=9.5, color=INK)
ax.text(115, 0.595,
        f"Method A's point estimate stays below Flash at every size measured\n"
        f"({y100:.3f} at 100,000 labels; 50,000 → 100,000 adds {y100 - y50:+.3f}). Flash is ahead\n"
        f"in {d['share_positive']:.1%} of test-set resamples, but the 95% interval marginally\n"
        "includes zero: the gap is suggestive rather than established.",
        va="center", ha="left", **TXT)
save(fig, "decision_chart")

# --- 2. Companion: accuracy --------------------------------------------------------
fig, ax, be, stats = base_chart(
    "accuracy", (0.65, 0.89), "Test accuracy (share routed correctly)",
    "Companion chart: on accuracy, Method A overtakes both LLMs with few labels")
lite, flash = be.loc[LITE], be.loc[FLASH]
assert bool(lite["crosses"]) and bool(flash["crosses"])
assert bool(lite["in_noise_at_low"]) and bool(flash["marginal_at_high"])
llm_label(ax, flash, "gemini-3.8-flash (capable)", 225_000, flash["llm_score"] + 0.0025, "right")
llm_label(ax, lite, "gemini-3.5-flash-lite (cheap)", 225_000, lite["llm_score"] + 0.0035, "right")
ax.text(8_000, 0.877, "Method A: TF-IDF + logistic regression (bars: lowest–highest of 3 draws)",
        ha="center", **TXT)

# Majority-class baseline (accuracy only: on macro-F1 it is far below the plotted range)
base = pd.read_csv("results/results_table.csv")
base = base.loc[base["method"].str.startswith("Majority baseline"), "accuracy"].iloc[0]
ax.axhline(base, color=MUTED, lw=1.2, ls=(0, (1.5, 2)), zorder=2)
ax.text(225_000, base + 0.0025, f"majority-class baseline {base:.4f} "
        "(always \u201cCredit reporting\u201d, reads nothing)", ha="right", fontsize=9.5, color=INK2)

# Flash-Lite: just above 100, inside the noise at 100 - bracket shaded, no point estimate
ax.axvspan(lite["n_low"], lite["n_high"], color=C_LITE, alpha=0.12, lw=0, zorder=1)
ax.annotate(f"Overtakes Flash-Lite just above {lite['n_low']:,.0f} labels: all 3 draws at "
            f"{lite['n_low']:,.0f} are below ({lite['runs_low_min']:.3f}–{lite['runs_low_max']:.3f}),\n"
            f"all 3 at {lite['n_high']:,.0f} above. No point estimate: the crossing is inside "
            "the draw-to-draw spread.\n"
            f"Labelling {lite['n_low']:,.0f}–{lite['n_high']:,.0f} ≈ {usd(lite['cost_main_low'])}–"
            f"{usd(lite['cost_main_high_n'])}, the cost of routing ≈ "
            f"{sig3(lite['volume_main_low']) / 1e3:,.0f}k–{sig3(lite['volume_main_high_n']) / 1e3:,.0f}k "
            "complaints through Flash-Lite",
            xy=(lite["n_low"] * 1.08, lite["llm_score"] - 0.002), xytext=(150, 0.668), ha="left",
            arrowprops=dict(LEADER, shrinkB=2), **TXT)

# Flash: around 2,000, not by 2,000
ax.axvspan(flash["n_low"], flash["n_high"], color=C_FLASH, alpha=0.10, lw=0, zorder=1)
ax.plot(flash["n_interp"], flash["llm_score"], marker="o", ms=11, mfc="none", mec=INK, mew=1.6, zorder=5)
short = int(flash["runs_high_n"]) - int(str(flash["runs_high_at_or_above"]).split("/")[0])
ax.annotate(f"Overtakes Flash around {flash['n_high']:,.0f} labels, not by {flash['n_high']:,.0f}:\n"
            f"the mean at {flash['n_high']:,.0f} ({flash['score_high']:.3f}) is above Flash, but "
            f"{short} of {int(flash['runs_high_n'])} draws\n"
            f"fell short ({flash['runs_high_min']:.4f} vs {flash['llm_score']:.4f}). "
            f"Interpolated ≈ {sig3(flash['n_interp']):,.0f} (hollow circle).\n"
            f"Labelling {flash['n_high']:,.0f} ≈ {usd(flash['cost_main_high_n'])}, the cost of routing\n"
            f"≈ {sig3(flash['volume_main_high_n']) / 1e3:,.0f}k complaints through Flash",
            xy=(flash["n_high"], flash["runs_high_min"]), xytext=(2_900, 0.778), ha="left",
            arrowprops=dict(LEADER, shrinkB=3), **TXT)
save(fig, "accuracy_chart")
