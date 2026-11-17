"""Method A: TF-IDF + logistic regression learning curve.

Output: results/method_a_raw.csv, results/learning_curve.csv
"""
import time
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.metrics import (accuracy_score, f1_score, confusion_matrix,
                             precision_recall_fscore_support)

test = pd.read_parquet("data/splits/test_set.parquet")
pool = pd.read_parquet("data/splits/train_pool.parquet")

# The brief's five sizes, plus 20,000 and 30,000 to locate the break-even
# between 10,000 and 50,000, and 100,000 to see whether the curve flattens
# (agreed 14 Nov 2026, see notes/decisions.md). The three small sizes are
# drawn three times and averaged, as the brief asks.
SIZES = [100, 500, 2000, 10000, 20000, 30000, 50000, 100000]
REPEATS = {100: 3, 500: 3, 2000: 3, 10000: 1, 20000: 1, 30000: 1,
           50000: 1, 100000: 1}


def build():
    return make_pipeline(
        TfidfVectorizer(min_df=2, ngram_range=(1, 2), sublinear_tf=True,
                        max_features=200_000, strip_accents="unicode"),
        LogisticRegression(max_iter=1000, class_weight="balanced", n_jobs=-1),
    )


rows, best = [], (None, -1, None)
for n in SIZES:
    if n > len(pool):
        print(f"skip n={n:,}: pool has only {len(pool):,}")
        continue
    for rep in range(REPEATS[n]):
        sample = pool.sample(n=n, random_state=1000 + rep)
        pipe = build()
        t0 = time.perf_counter()
        pipe.fit(sample["narrative"], sample["product"])
        fit_s = time.perf_counter() - t0

        t0 = time.perf_counter()
        pred = pipe.predict(test["narrative"])
        pred_s = time.perf_counter() - t0

        acc = accuracy_score(test["product"], pred)
        mf1 = f1_score(test["product"], pred, average="macro")
        rows.append({"n": n, "rep": rep, "accuracy": acc, "macro_f1": mf1,
                     "fit_seconds": round(fit_s, 1),
                     "sec_per_1000_predict": round(pred_s * 1000 / len(test), 3)})
        print(f"n={n:>6,} rep={rep}  acc={acc:.4f}  macroF1={mf1:.4f}  "
              f"fit={fit_s:.0f}s")
        # Confusion matrix and per-category scores come from the largest
        # training size (fixed in advance), not from whichever run scored best
        # on the test set - choosing by test score would be a test-set peek.
        if n == max(SIZES):
            best = (pipe, mf1, pred)

raw = pd.DataFrame(rows)
raw.to_csv("results/method_a_raw.csv", index=False)

curve = raw.groupby("n").agg(
    accuracy_mean=("accuracy", "mean"),
    macro_f1_mean=("macro_f1", "mean"),
    macro_f1_min=("macro_f1", "min"),
    macro_f1_max=("macro_f1", "max"),
    sec_per_1000=("sec_per_1000_predict", "mean"),
).round(4)
curve.to_csv("results/learning_curve.csv")
print("\n" + curve.to_string())

labels = sorted(test["product"].unique())
cm = confusion_matrix(test["product"], best[2], labels=labels)
pd.DataFrame(cm, index=labels, columns=labels).to_csv(
    "results/method_a_confusion.csv")
p, r, f, s = precision_recall_fscore_support(test["product"], best[2],
                                             labels=labels, zero_division=0)
per_cat = pd.DataFrame({"test_n": s, "precision": p.round(3),
                        "recall": r.round(3), "f1": f.round(3)}, index=labels)
per_cat.sort_values("test_n", ascending=False).to_csv(
    "results/method_a_per_category.csv")
print(f"\nPer-category scores at n={max(SIZES):,}:")
print(per_cat.sort_values("test_n", ascending=False).to_string())
print("\nSaved results/learning_curve.csv, method_a_raw.csv, "
      "method_a_confusion.csv, method_a_per_category.csv")
print("\nTop confusions:")
cmdf = pd.DataFrame(cm, index=labels, columns=labels)
pairs = [(cmdf.loc[a, b], a, b) for a in labels for b in labels if a != b]
for cnt, a, b in sorted(pairs, reverse=True)[:5]:
    print(f"  {cnt:>4}  true={a}  ->  predicted={b}")
