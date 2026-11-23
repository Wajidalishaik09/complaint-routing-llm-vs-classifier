"""Human audit of the Gemini-assisted error-analysis verdicts: draw and build.

Background (notes/decisions.md, 23 Nov 2026): of the 203 queue items, items
1-20 were adjudicated by hand on 21 Nov; items 21-203 were adjudicated on
23 Nov with help from Gemini, which is also Method B in this project. This
script draws a plain random sample of 45 items from queue positions 21-203
and builds a blind review page for the author to adjudicate by hand. The
agreement between the hand verdicts and the Gemini-assisted verdicts on the
same items is the audit.

Rules kept: the method key (errors/key/queue_key.csv) is NOT read; the draw
uses queue positions only, with a recorded seed; the page shows only the
complaint, the consumer's label and the model's label, as before; the
Gemini-assisted verdicts are not shown.

Output:
  errors/audit/audit_sample.csv   the 45 items drawn (item, complaint_id, position)
  errors/audit/audit_page.html    blind review page for the 45 items
"""
import json
import pathlib
import re

import numpy as np
import pandas as pd

SEED = 20261123
N_AUDIT = 45

queue = json.loads(pathlib.Path("errors/review_queue.json").read_text())
assert len(queue) == 203
pool = list(range(21, 204))                        # queue positions 21..203
rng = np.random.default_rng(SEED)
positions = sorted(int(p) for p in rng.choice(pool, size=N_AUDIT, replace=False))
order = rng.permutation(N_AUDIT)                   # review order, shuffled
items = [queue[positions[i] - 1] for i in order]

out = pathlib.Path("errors/audit")
out.mkdir(parents=True, exist_ok=True)
pd.DataFrame({"audit_order": range(1, N_AUDIT + 1),
              "item": [x["item"] for x in items],
              "complaint_id": [x["complaint_id"] for x in items],
              "queue_position": [positions[i] for i in order]}).to_csv(
    out / "audit_sample.csv", index=False)

# Same blind page as src/10_review_page.py, with its own storage key and file name.
src = pathlib.Path("src/10_review_page.py").read_text()
rubric = re.search(r'RUBRIC = """(.*?)"""', src, re.S).group(1)
page = pathlib.Path("src/10_review_template.html").read_text()
intro_floor = re.search(r"<li>Work down the queue in order\..*?</li>", page, re.S).group(0)
page = (page
        .replace("<title>Blind Error Review</title>", "<title>Blind Audit Review</title>")
        .replace("Blind error review · __N__ items", "Blind audit · __N__ items")
        .replace(intro_floor,
                 "<li>This is the <b>human audit</b>: a random sample of items. Read each "
                 "complaint fully, at an honest reading pace, and decide it yourself. Do not use "
                 "any AI tool. Your verdicts are compared with the earlier ones afterwards.</li>")
        .replace("'error-review-blind-v1'", "'error-audit-blind-v1'")
        .replace("error_review_results.csv", "error_audit_results.csv")
        .replace("__ITEMS__", json.dumps(items, ensure_ascii=False).replace("</", "<\\/"))
        .replace("__RUBRIC_SHORT__", rubric.replace("<h3>Rubric</h3>", ""))
        .replace("__RUBRIC__", rubric)
        .replace("__FLOOR__", str(N_AUDIT))
        .replace("__N__", str(N_AUDIT)))
assert "__" not in re.sub(r"<script>.*?</script>", "", page, flags=re.S).replace("__proto__", "")
(out / "audit_page.html").write_text(page)
print(f"Seed {SEED}: {N_AUDIT} items drawn from queue positions 21-203; "
      f"first positions {positions[:5]} ...")
print("errors/audit/audit_sample.csv, errors/audit/audit_page.html")
