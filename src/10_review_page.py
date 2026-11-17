"""Error analysis, step 2: build the blind review page from the queue.

Reads errors/review_queue.json and errors/sample_log.txt (floor position).
The page shows each item's complaint, consumer's label and model's label,
never which model produced it. The rubric shown is the one recorded in
notes/decisions.md on 17 Nov 2026, before any test complaint was read.

Usage:  python src/10_review_page.py
Output: errors/review_page.html
"""
import json
import pathlib
import re

queue = json.loads(pathlib.Path("errors/review_queue.json").read_text())
floor = int(re.search(r"reached at item (\d+)", pathlib.Path("errors/sample_log.txt").read_text()).group(1))

RUBRIC = """<h3>Rubric</h3>
<p>For every item: <b>what is the one product the consumer mainly needs fixed, and by whom?</b></p>
<table>
<tr><th>Verdict</th><th>Definition</th><th>Worked example (dev set, not test)</th></tr>
<tr><td>1. The model was wrong</td><td>The consumer's label is a defensible main product and the model's label is not.</td><td>A complaint against Experian, TransUnion and Equifax that the credit reports show accounts inaccurately. Consumer: Credit reporting. Model: Debt collection. The bureaus' reporting is the problem; the accounts are only what is disputed.</td></tr>
<tr><td>2. The consumer's label was wrong</td><td>The model's label is the main product and the consumer's label is not defensible.</td><td>A letter to Experian asking to remove an outdated address from the credit report. Consumer: Debt collection. Model: Credit reporting. No debt is being collected or disputed.</td></tr>
<tr><td>3. Genuinely two products</td><td>A substantial, separate request about each product, so both labels are defensible. A passing mention is not enough.</td><td>A debt-validation request to a collector under the FDCPA that also asks for the account's credit reporting to stop until validated. Consumer: Credit reporting. Model: Debt collection.</td></tr>
<tr><td>Doesn't fit</td><td>Neither label is defensible (a third product is right), or too little content to decide. Write a note.</td><td>—</td></tr>
</table>
<p>A complaint to a credit bureau about what is on a report is Credit reporting even when the items are loans, cards or collections. A complaint fighting a collector about whether the debt is owed is Debt collection even when it mentions the credit report.</p>
<p>Rubric check: if more than about 5% of items do not fit, stop and tell Claude; the rubric gets revised and the items already done are re-reviewed.</p>"""
SHORT = RUBRIC.replace("<h3>Rubric</h3>", "")

page = (pathlib.Path(__file__).with_name("10_review_template.html").read_text()
        .replace("__ITEMS__", json.dumps(queue, ensure_ascii=False).replace("</", "<\\/"))
        .replace("__RUBRIC_SHORT__", SHORT)
        .replace("__RUBRIC__", RUBRIC)
        .replace("__FLOOR__", str(floor))
        .replace("__N__", str(len(queue))))
pathlib.Path("errors/review_page.html").write_text(page)
print(f"errors/review_page.html: {len(queue)} items, floor at item {floor}")
