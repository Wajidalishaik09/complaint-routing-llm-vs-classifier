# Compressed Plan — Week 1 + Week 2 in 2 days

## TODAY (Tue 3 Nov) — target 5 hours

### Block 1 · Terminal setup (20 min)
Open Terminal, paste these one at a time:

    cd ~/Downloads/research\ Guha
    python3 -m venv .venv
    source .venv/bin/activate
    pip install --upgrade pip
    pip install pandas scikit-learn matplotlib pyarrow python-dotenv anthropic

Then:

    git init && git add -A && git commit -m "Project scaffold"

NOTE: every new Terminal window needs `source .venv/bin/activate` again.

### Block 2 · Email Dr. Guha NOW (5 min)
Book the Week 1 checkpoint. It is the one thing that cannot be compressed.
Say: data filtered, test set sealed, category table ready — ask for 20 minutes
this week. Mention you are also running Method A early.

### Block 3 · Download the data (30 min)
CFPB Consumer Complaint Database narratives archive, FOIA reading room.
Get one or two export files covering roughly Mar–Aug 2026.
Save into `data/raw/`. Never edit those files.
Record the URL, filename, size and date in notes/logbook.md.

### Block 4 · Inspect (30 min)
    python src/01_load.py data/raw/<your-file>.csv

Read the three sample complaints it prints. Actually read them.
If it says a column was not found, copy the exact column name from the
printed list into the NARR/PROD/DATE constants at the top of the script.

Write in logbook: total rows, how many have narratives, the category counts.

### Block 5 · Filter (20 min)
    python src/02_filter.py data/raw/<your-file>.csv

Copy the printed funnel into your logbook verbatim. It goes in the report.

### Block 6 · Category count table (30 min)
This is your Week 1 checkpoint deliverable.

    python - <<'PY'
    import pandas as pd
    df = pd.read_parquet("data/interim/filtered.parquet")
    df["n_words"] = df["narrative"].str.split().str.len()
    s = df.groupby("product").agg(n=("narrative","size"),
                                  median_words=("n_words","median"))
    s["pct"] = (100*s["n"]/s["n"].sum()).round(1)
    s = s.sort_values("n", ascending=False)
    s.to_csv("results/category_counts.csv")
    print(s.to_string())
    PY

### Block 7 · SEAL THE SPLITS (30 min) — the careful hour
    python src/03_split.py
    shasum -a 256 data/splits/test_set.parquet >> notes/checksums.txt
    git add -A && git commit -m "Seal test and dev sets (seed 42)"

Then write in your logbook, in capitals:
TEST SET SEALED 2026-11-03. CHECKSUM RECORDED. NOT TO BE OPENED UNTIL METHOD A.

After this point: no re-running 03_split.py. Ever.

### Block 8 · Study, non-negotiable (45 min)
Only two concepts today. Both are needed tomorrow.
1. StatQuest, "Machine Learning Fundamentals: Cross Validation" (15 min)
2. StatQuest, "Term Frequency-Inverse Document Frequency" (12 min)
Then write both in notes/glossary.md in your own words, without looking.

### Block 9 · Start the long run before bed (10 min)
    caffeinate -i python src/04_method_a.py 2>&1 | tee results/method_a_log.txt

The 50,000 fit takes a while. `caffeinate -i` stops the Mac sleeping and
`tee` saves the output. Leave it running overnight.

---

## TOMORROW (Wed 4 Nov) — target 4 hours

### Block 1 · Read the learning curve (45 min)
Open results/learning_curve.csv and results/method_a_confusion.csv.
Write in logbook: where the curve starts to flatten, and the top three
confused category pairs with your explanation of why they're confusable.

### Block 2 · Study metrics (45 min)
scikit-learn user guide, "Classification metrics", section 3.3.2.
You must be able to say why macro-F1 is reported next to accuracy before
you meet Dr. Guha. Write it in glossary.md.

### Block 3 · API setup + spending cap (45 min)
Create the provider account. BEFORE generating a key, set the monthly
spending cap to $20 and screenshot it into results/.
Put the key in a file called `.env` (already gitignored):

    ANTHROPIC_API_KEY=sk-ant-...

Then test one call and confirm you can read input_tokens and output_tokens
off the response. Those exact fields are what the Week 4 cost work needs.

### Block 4 · Prompt v1 on 10 dev complaints (1 h)
Write prompt v1 into notes/prompts.md. Run it on 10 complaints from
data/splits/dev_set.parquet ONLY. Never the test set.

### Block 5 · Draft Methods section (45 min)
500 words on Method A, straight out of notes/decisions.md.
Doing this now saves a full day in Week 6.

### Block 6 · Commit and log
    git add -A && git commit -m "Week 1+2: data, splits, Method A learning curve"

---

## What you will have after 2 days
- Category count table (Week 1 deliverable)
- Sealed, checksummed test and dev sets
- Full Method A learning curve across 5 training sizes (Week 2 deliverable)
- Confusion matrix and timing
- API working with a cap, prompt v1 drafted (Week 3 started)

That puts you roughly 10 days ahead of the brief's schedule.

## What you are NOT allowed to compress
1. The sealed test set. One shot, done carefully.
2. Timing yourself labelling 50 complaints (Week 4). Measured, never estimated.
3. Reading 150-200 disagreements by hand (Week 5). This is the part that
   makes the project yours.
4. The two checkpoint meetings with Dr. Guha.
