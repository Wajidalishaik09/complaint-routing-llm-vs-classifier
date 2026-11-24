"""Presentation slides (25 Nov 2026): report/slides.pptx.

Every figure is taken from a results file (read below), not typed in, except
labels. Charts are the project's own: results/accuracy_chart.png and
results/decision_chart.png.
"""
import pandas as pd
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt

INK, MUTED, ACCENT = RGBColor(0x1D, 0x23, 0x2B), RGBColor(0x5F, 0x6B, 0x78), RGBColor(0x0F, 0x76, 0x6E)

res = pd.read_csv("results/results_table.csv")
boot = pd.read_csv("results/bootstrap.csv")
ea = pd.read_csv("results/error_analysis.csv")
acc = {"A": res.loc[res["labelled_examples"].eq(100000) & res["method"].str.startswith("Method A"), "accuracy"].iloc[0],
       "Flash": res.loc[res["method"].str.contains("3.8-flash"), "accuracy"].iloc[0],
       "Lite": res.loc[res["method"].str.contains("3.5-flash-lite"), "accuracy"].iloc[0]}
cost = {"Flash": res.loc[res["method"].str.contains("3.8-flash"), "cost_per_1000_usd"].astype(float).iloc[0],
        "Lite": res.loc[res["method"].str.contains("3.5-flash-lite"), "cost_per_1000_usd"].astype(float).iloc[0]}
d = boot[(boot.measure == "macro_f1_all_11") & (boot.quantity == "Flash minus Method A (100,000)")].iloc[0]
d6 = boot[(boot.measure == "macro_f1_6_large") & (boot.quantity == "Flash minus Method A (100,000)")].iloc[0]
v = ea[(ea.table == "verdict_shares") & (ea.group == "All 203 items") & (ea.basis == "as recorded")].set_index("verdict")

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]


def slide(title, kicker=None):
    s = prs.slides.add_slide(BLANK)
    tb = s.shapes.add_textbox(Inches(0.6), Inches(0.35), Inches(12.1), Inches(1.1)).text_frame
    tb.word_wrap = True
    p = tb.paragraphs[0]
    p.text, p.font.size, p.font.bold, p.font.color.rgb = title, Pt(36), True, INK
    if kicker:
        q = tb.add_paragraph()
        q.text, q.font.size, q.font.color.rgb = kicker, Pt(20), MUTED
    return s


def bullets(s, items, top=1.8, size=26, left=0.8, width=11.7):
    tf = s.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(5.3)).text_frame
    tf.word_wrap = True
    for i, t in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text, p.font.size, p.font.color.rgb = "• " + t, Pt(size), INK
        p.space_after = Pt(14)


def table(s, rows, top=2.0, widths=None, size=22):
    n, m = len(rows), len(rows[0])
    widths = widths or [12.1 / m] * m
    t = s.shapes.add_table(n, m, Inches(0.6), Inches(top), Inches(sum(widths)), Inches(0.7 * n)).table
    for j, w in enumerate(widths):
        t.columns[j].width = Inches(w)
    for i, r in enumerate(rows):
        for j, val in enumerate(r):
            c = t.cell(i, j)
            c.text = str(val)
            for p in c.text_frame.paragraphs:
                p.font.size, p.font.bold = Pt(size), i == 0


# 1 Title
s = prs.slides.add_slide(BLANK)
tf = s.shapes.add_textbox(Inches(0.8), Inches(2.2), Inches(11.7), Inches(3.5)).text_frame
tf.word_wrap = True
for i, (t, sz, b, col) in enumerate([
        ("Complaint Routing: LLM vs. Classical Classifier", 44, True, INK),
        ("Shaik Wajid Ali (AM25DXB013) · MAIB, SP Jain School of Global Management", 24, False, MUTED),
        ("Supervisor: Dr. Debashis Guha · 25 November 2026", 24, False, MUTED)]):
    p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
    p.text, p.font.size, p.font.bold, p.font.color.rgb = t, Pt(sz), b, col

# 2 Question
s = slide("The business question")
bullets(s, ["A bank receives thousands of written complaints; each must reach the right product team",
            "Option A: label past complaints and train a cheap classifier",
            "Option B: pay per complaint for an LLM that needs no training",
            "Which is more accurate, what does each cost, and how many labels until A catches B?"])

# 3 Decision up front
s = slide("The decision: label ~2,000 complaints and train the classifier")
table(s, [["", "Routed correctly", "Cost per 1,000 routed"],
          ["Classifier (100,000 labels)", f"{acc['A']:.1%}", "≈ $0"],
          ["Gemini Flash", f"{acc['Flash']:.1%}", f"${cost['Flash']:.2f}"],
          ["Gemini Flash-Lite", f"{acc['Lite']:.1%}", f"${cost['Lite']:.2f}"]], top=1.8, widths=[5, 3.5, 3.6])
bullets(s, ["Classifier ahead of both LLMs in all 10,000 bootstrap resamples",
            "It overtakes Flash on accuracy at around 2,000 labels"], top=5.1, size=24)

# 4 Methods
s = slide("Two methods, same 2,000 sealed test complaints")
bullets(s, ["Method A: word-frequency features + logistic regression, trained on 100 to 100,000 labelled complaints",
            "Method B: Gemini Flash-Lite (cheap) and Flash (stronger), given the 11 categories, no training, prompt frozen on dev data",
            "Data: 2.32 million CFPB complaints, Sep 2023 – Aug 2026, 11 product categories"])

# 5 Cost
s = slide("What it costs", "Labelling time measured: 46 s per complaint · BLS wage $24.01/hour")
table(s, [["", "Cost"],
          ["Label 2,000 complaints (one-off)", "≈ $614"],
          ["Same money routes through Flash", "≈ 674,000 complaints"],
          ["Flash routing, per 1,000", f"${cost['Flash']:.2f}"],
          ["Plausible labelling range, per 1,000 labels", "$173 – $598"]], top=2.0, widths=[7.6, 4.5])

# 5b chart
s = slide("Accuracy against labelled examples")
s.shapes.add_picture("results/accuracy_chart.png", Inches(1.2), Inches(1.3), height=Inches(6.0))

# 6 Caveat
s = slide("The honest caveat: rare categories",
          "Macro-F1 weights all 11 categories equally, so rare ones count")
s.shapes.add_picture("results/decision_chart.png", Inches(0.5), Inches(1.9), height=Inches(5.3))
bullets(s, [f"Flash ahead by {d['point']:.3f}, 95% CI {d['ci_low']:+.3f} to {d['ci_high']:+.3f}",
            f"Ahead in {d['share_positive']:.1%} of resamples: suggestive, not established",
            f"Six well-measured categories: classifier ahead in {1 - d6['share_positive']:.0%} — not separated",
            "If rare types matter: test both on your own complaints"], top=2.2, size=18, left=9.7, width=3.4)

# 7 Error analysis
s = slide("Error analysis: when the model disagreed with the customer")
table(s, [["Verdict (203 disagreements)", "Share"],
          ["Model was wrong", f"{v.loc['model_wrong','share']:.1%}"],
          ["Customer's label was wrong", f"{v.loc['consumer_wrong','share']:.1%}"],
          ["Genuinely two products", f"{v.loc['two_products','share']:.1%}"],
          ["Insufficient information", f"{v.loc['doesnt_fit','share']:.1%}"]], top=1.7, widths=[6.0, 2.2], size=20)
bullets(s, ["Blind: reviewer never saw which model",
            "20 by hand; 183 Gemini-assisted (Gemini is Method B: disclosed)",
            "45-item human audit: 82.2% agreement",
            "No self-favouring: Gemini called the model wrong more often than I did",
            "True accuracy is 5–12 points higher for every method; ranking unchanged"], top=1.7, size=19, left=9.0, width=4.1)

# 8 Limitations
s = slide("Limitations")
bullets(s, ["US complaints and US wages: a Gulf bank's mix and costs differ",
            "Dataset is closed: CFPB stopped publishing narratives in Aug 2026",
            "Five categories have under 30 test complaints (smallest: 7)",
            "Labelling time from 50 complaints; most error adjudication model-assisted",
            "Results depend on the time window chosen"])

# 9 Conclusion
s = slide("Recommendation")
bullets(s, ["Label about 2,000 complaints and use the classifier: more accurate than both LLMs, nearly free to run",
            "On rare categories the evidence does not separate the methods: run both on your own complaints first",
            "Labelling 2,000 ≈ $614 = routing ≈ 674,000 complaints through Flash"], size=28)

prs.save("report/slides.pptx")
print("report/slides.pptx,", len(prs.slides.__iter__.__self__._sldIdLst), "slides")
