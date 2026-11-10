"""Method B — LLM with no training (Gemini API).

Sends each complaint to one model with a fixed prompt and saves every answer
to a JSONL file the moment it arrives, so an interrupted run resumes where it
stopped. Answers are checked against the 11 category names exactly; invalid
answers are counted and reported, never corrected.

Usage (dev set only, while designing the prompt):
    python src/05_method_b.py --model gemini-3.5-flash-lite --prompt prompts/v1.txt --split dev --n 20
    python src/05_method_b.py --model gemini-3.5-flash-lite --prompt prompts/v1.txt --split dev

The test set needs --approve-test-run and a frozen (committed) prompt; it is
run once, in Step C, only after the supervisor-facing prompt is frozen.

Needs the environment variable GEMINI_API_KEY. The key is never printed.
Output: results/method_b/<split>_<model>_<prompt>.jsonl
"""
import argparse
import hashlib
import json
import pathlib
import subprocess
import sys
import time
from datetime import datetime, timezone

import pandas as pd
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix

CATEGORIES = [
    "Checking or savings account",
    "Credit card",
    "Credit reporting or other personal consumer reports",
    "Debt collection",
    "Debt or credit management",
    "Money transfer, virtual currency, or money service",
    "Mortgage",
    "Payday loan, title loan, personal loan, or advance loan",
    "Prepaid card",
    "Student loan",
    "Vehicle loan or lease",
]
INVALID = "INVALID"

p = argparse.ArgumentParser()
p.add_argument("--model", required=True)
p.add_argument("--prompt", required=True, help="path to the prompt text file")
p.add_argument("--split", choices=["dev", "test"], required=True)
p.add_argument("--n", type=int, default=None, help="only the first n complaints")
p.add_argument("--thinking", default="minimal",
               help="thinking_level: minimal | low | medium | high")
p.add_argument("--temperature", type=float, default=0.0)
p.add_argument("--max-output-tokens", type=int, default=2048)
p.add_argument("--approve-test-run", action="store_true")
args = p.parse_args()

prompt_path = pathlib.Path(args.prompt)
system_prompt = prompt_path.read_text()
prompt_sha = hashlib.sha256(system_prompt.encode()).hexdigest()[:12]

# Guard the test set: the brief allows exactly one run of a frozen prompt.
if args.split == "test":
    if not args.approve_test_run:
        sys.exit("Refusing to touch the test set without --approve-test-run.")
    dirty = subprocess.run(["git", "status", "--porcelain", str(prompt_path)],
                           capture_output=True, text=True).stdout.strip()
    tracked = subprocess.run(["git", "ls-files", str(prompt_path)],
                             capture_output=True, text=True).stdout.strip()
    if dirty or not tracked:
        sys.exit("Prompt must be committed (frozen) before the test run.")

df = pd.read_parquet(f"data/splits/{args.split}_set.parquet")
if args.n:
    df = df.head(args.n)
assert set(df["product"]) <= set(CATEGORIES), "unexpected label in data"

out_dir = pathlib.Path("results/method_b")
out_dir.mkdir(parents=True, exist_ok=True)
out = out_dir / f"{args.split}_{args.model}_{prompt_path.stem}.jsonl"

done = set()
if out.exists():
    for line in out.read_text().splitlines():
        rec = json.loads(line)
        if rec.get("error") is None:
            done.add(rec["complaint_id"])
todo = df[~df["complaint_id"].isin(done)]
print(f"{args.model} | {args.split} | prompt {prompt_path.name} ({prompt_sha})")
print(f"thinking={args.thinking}  temperature={args.temperature}")
print(f"{len(df)} complaints, {len(done)} already saved, {len(todo)} to run\n")

from google import genai
from google.genai import types

# reads GEMINI_API_KEY; 120 s limit per call so a stalled request cannot hang the run
client = genai.Client(http_options=types.HttpOptions(timeout=120_000))
config = types.GenerateContentConfig(
    system_instruction=system_prompt,
    temperature=args.temperature,
    max_output_tokens=args.max_output_tokens,
    thinking_config=types.ThinkingConfig(thinking_level=args.thinking),
)

run_start = time.perf_counter()
with out.open("a") as fh:
    for i, row in enumerate(todo.itertuples(index=False), 1):
        rec = {"complaint_id": row.complaint_id, "model": args.model,
               "prompt": prompt_path.name, "prompt_sha": prompt_sha,
               "thinking": args.thinking, "temperature": args.temperature}
        for attempt in range(6):
            t0 = time.perf_counter()
            try:
                resp = client.models.generate_content(
                    model=args.model,
                    contents=f"Complaint:\n{row.narrative}",
                    config=config)
                elapsed = time.perf_counter() - t0
                u = resp.usage_metadata
                raw = resp.text if resp.text is not None else ""
                rec.update({
                    "raw_answer": raw,
                    "prediction": raw.strip() if raw.strip() in CATEGORIES else INVALID,
                    "label": row.product,
                    "input_tokens": u.prompt_token_count,
                    "output_tokens": u.candidates_token_count or 0,
                    "thinking_tokens": u.thoughts_token_count or 0,
                    "total_tokens": u.total_token_count,
                    "finish_reason": str(resp.candidates[0].finish_reason)
                                     if resp.candidates else None,
                    "elapsed_s": round(elapsed, 3),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "error": None,
                })
                break
            except Exception as e:  # API errors and network timeouts
                code = getattr(e, "code", None)
                timed_out = "timeout" in type(e).__name__.lower()
                if (code in (429, 500, 503, 504) or timed_out) and attempt < 5:
                    print(f"  retry {attempt + 1}/5 after "
                          f"{code or type(e).__name__}")
                    time.sleep(2 ** attempt * 5)
                    continue
                rec.update({"error": f"{code}: {str(e)[:200]}",
                            "timestamp": datetime.now(timezone.utc).isoformat()})
                break
        fh.write(json.dumps(rec) + "\n")
        fh.flush()
        if rec["error"]:
            print(f"  [{i}] {row.complaint_id}  ERROR {rec['error']}")
        elif i % 20 == 0 or i == len(todo):
            print(f"  {i}/{len(todo)} done")

wall = time.perf_counter() - run_start

# ---- Score everything saved for this split/model/prompt ----
recs = [json.loads(l) for l in out.read_text().splitlines()]
res = pd.DataFrame([r for r in recs if r.get("error") is None]) \
        .drop_duplicates("complaint_id", keep="last")
res = res[res["complaint_id"].isin(df["complaint_id"])]
n_err = sum(1 for r in recs if r.get("error"))

y, yhat = res["label"], res["prediction"]
acc = accuracy_score(y, yhat)
# Macro-F1 averaged over the categories that appear as a label or a valid
# prediction - the same label set sklearn's default gives Method A. An invalid
# answer is not a category; it counts as a wrong prediction for its true label.
f1_labels = sorted((set(y) | set(yhat)) - {INVALID})
mf1 = f1_score(y, yhat, labels=f1_labels, average="macro", zero_division=0)
n_invalid = int((yhat == INVALID).sum())

print(f"\nscored {len(res)} complaints  (API errors logged: {n_err})")
print(f"accuracy  {acc:.4f}")
print(f"macro-F1  {mf1:.4f}   (over {len(f1_labels)} categories present)")
print(f"invalid answers  {n_invalid}")
if n_invalid:
    print(res.loc[yhat == INVALID, "raw_answer"].value_counts().head(10).to_string())
print(f"\ntokens per complaint (mean): input {res['input_tokens'].mean():.0f}, "
      f"output {res['output_tokens'].mean():.1f}, "
      f"thinking {res['thinking_tokens'].mean():.1f}")
print(f"tokens total: input {res['input_tokens'].sum():,}, "
      f"output+thinking {(res['output_tokens'] + res['thinking_tokens']).sum():,}")
print(f"mean seconds per call {res['elapsed_s'].mean():.2f}  "
      f"(this run wall time {wall:.0f}s)")

wrong = res[yhat != y]
if len(wrong):
    print("\nMisrouted (label -> prediction):")
    print(wrong.groupby(["label", "prediction"]).size()
          .sort_values(ascending=False).head(10).to_string())
print(f"\nSaved {out}")
