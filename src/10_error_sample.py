"""Error analysis, step 1: draw the blind review queue.

Brief ("Error analysis"): "Draw 150 to 200 test complaints where the LLM's
answer differs from the label. Read each one and place it in one of three
groups ... Repeat the check on a smaller sample of Method A's errors for
comparison."

Design (notes/decisions.md, 17 Nov 2026, fixed before any test complaint was
read):
- 90 Flash, 90 Flash-Lite and 60 Method A disagreements, each drawn at random
  from that method's disagreements (seed 42). Not stratified by error type.
- Flash-Lite's INVALID answer names no category and is left out of its pool.
- Identical (complaint, model label) pairs are shown once.
- All items go into ONE random queue. The review page shows the complaint,
  the consumer's label and the model's label, never which model. Any prefix
  of the queue is an unbiased sample; the floor is the shortest prefix with
  at least 150 LLM and 50 Method A disagreements.

Method A's per-complaint test predictions were not saved by
src/04_method_a.py, so they are regenerated here with the identical recipe
(n=100,000, random_state=1000) and checked against the saved confusion matrix
before use. Saved to results/method_a_test_predictions.csv.

Output:
  errors/review_queue.json        blind items (what the page shows)
  errors/key/queue_key.csv        item -> methods. Not to be opened until
                                  adjudication is complete.
  errors/sample_log.txt           counts and the floor position (no sources)
"""
import json
import pathlib

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.pipeline import make_pipeline

SEED = 42
N = {"gemini-3.8-flash": 90, "gemini-3.5-flash-lite": 90, "method_a_100k": 60}
LLMS = ("gemini-3.8-flash", "gemini-3.5-flash-lite")
FLOOR_LLM, FLOOR_A = 150, 50

test = pd.read_parquet("data/splits/test_set.parquet")
test["complaint_id"] = test["complaint_id"].astype(str)
truth = dict(zip(test["complaint_id"], test["product"]))
text = dict(zip(test["complaint_id"], test["narrative"]))
labels = sorted(test["product"].unique())

# --- Method A predictions at n=100,000 (same recipe as src/04_method_a.py) ----
pred_path = pathlib.Path("results/method_a_test_predictions.csv")
if not pred_path.exists():
    pool = pd.read_parquet("data/splits/train_pool.parquet")
    sample = pool.sample(n=100_000, random_state=1000)
    pipe = make_pipeline(
        TfidfVectorizer(min_df=2, ngram_range=(1, 2), sublinear_tf=True,
                        max_features=200_000, strip_accents="unicode"),
        LogisticRegression(max_iter=1000, class_weight="balanced", n_jobs=-1))
    pipe.fit(sample["narrative"], sample["product"])
    pd.DataFrame({"complaint_id": test["complaint_id"],
                  "prediction": pipe.predict(test["narrative"])}).to_csv(pred_path, index=False)
pa = pd.read_csv(pred_path, dtype={"complaint_id": str})
saved_cm = pd.read_csv("results/method_a_confusion.csv", index_col=0)
cm = confusion_matrix([truth[c] for c in pa["complaint_id"]], pa["prediction"], labels=labels)
assert (cm == saved_cm.loc[labels, labels].to_numpy()).all(), "Method A predictions do not reproduce"
preds = {"method_a_100k": dict(zip(pa["complaint_id"], pa["prediction"]))}

for m in LLMS:
    rows = [json.loads(l) for l in open(f"results/method_b/test_{m}_v2.jsonl")]
    ok = [r for r in rows if r.get("error") is None]
    assert len(ok) == len(test)
    preds[m] = {str(r["complaint_id"]): r["prediction"] for r in ok}

# --- per-method random samples of disagreements -------------------------------
rng = np.random.default_rng(SEED)
picked, pools = {}, {}
for m, k in N.items():
    pool = sorted(c for c, p in preds[m].items()
                  if p != truth[c] and p in labels)  # INVALID is not a category
    pools[m] = len(pool)
    picked[m] = list(rng.choice(pool, size=k, replace=False))

# --- one blind queue; identical (complaint, model label) pairs shown once ----
items = {}
for m, ids in picked.items():
    for c in ids:
        items.setdefault((c, preds[m][c]), set()).add(m)
keys = sorted(items)
order = rng.permutation(len(keys))
queue, key_rows = [], []
for pos, i in enumerate(order, start=1):
    c, model_label = keys[i]
    item_id = f"E{pos:03d}"
    queue.append({"item": item_id, "complaint_id": c, "text": text[c],
                  "consumer_label": truth[c], "model_label": model_label})
    key_rows.append({"item": item_id, "complaint_id": c, "model_label": model_label,
                     "methods": "+".join(sorted(items[keys[i]]))})
key = pd.DataFrame(key_rows)

# Floor: shortest prefix with >= 150 LLM and >= 50 Method A disagreements.
llm_cum = key["methods"].apply(lambda s: sum(m in s.split("+") for m in LLMS)).cumsum()
a_cum = key["methods"].str.contains("method_a_100k").astype(int).cumsum()
floor = int(((llm_cum >= FLOOR_LLM) & (a_cum >= FLOOR_A)).idxmax()) + 1

out = pathlib.Path("errors")
(out / "key").mkdir(parents=True, exist_ok=True)
(out / "review_queue.json").write_text(json.dumps(queue, ensure_ascii=False, indent=0))
key.to_csv(out / "key" / "queue_key.csv", index=False)
(out / "key" / "README.md").write_text(
    "Do not open queue_key.csv until every item in the review queue has been\n"
    "adjudicated: it says which method produced each model label, and the\n"
    "review is blind by design (notes/decisions.md, 17 Nov 2026).\n")
log = [f"Seed {SEED}. Disagreement pools: " + ", ".join(f"{m} {pools[m]}" for m in N),
       "Drawn: " + ", ".join(f"{m} {k}" for m, k in N.items()) + f" = {sum(N.values())}",
       f"Unique items after merging identical (complaint, model label) pairs: {len(queue)}",
       f"Unique complaints: {key['complaint_id'].nunique()}",
       f"Floor (>= {FLOOR_LLM} LLM and >= {FLOOR_A} Method A disagreements) reached at item {floor} of {len(queue)}",
       "Method A predictions reproduce results/method_a_confusion.csv exactly."]
(out / "sample_log.txt").write_text("\n".join(log) + "\n")
print("\n".join(log))
