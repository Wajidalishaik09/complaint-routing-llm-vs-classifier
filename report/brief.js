// Six-page condensed research report, A4 academic format, single column.
const {
  Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
  WidthType, ShadingType, AlignmentType, Packer, Document,
  Footer, PageNumber, NumberFormat,
} = require("docx");
const fs = require("fs");

const FONT = "Times New Roman";
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { top: 1150, bottom: 1100, left: 1250, right: 1250 };
const TEXT_W = 11906 - 1250 - 1250;     // 9406 DXA
const SZ = 22;       // 11pt body
const SZ_CAP = 18;   // 9pt captions / tables
const LINE = 240;    // single spacing

const R = "/home/claude/complaint-routing-llm-vs-classifier/results/";

function p(content, o = {}) {
  const children = Array.isArray(content) ? content
    : [new TextRun({ text: content, size: SZ, font: FONT })];
  return new Paragraph({
    children,
    spacing: { line: LINE, after: o.after === undefined ? 85 : o.after },
    alignment: o.align || AlignmentType.JUSTIFIED,
  });
}
const run = (t, o = {}) => new TextRun({ text: t, size: SZ, font: FONT, ...o });
const bold = (t) => run(t, { bold: true });
const ital = (t) => run(t, { italics: true });

function bullet(content) {
  const children = Array.isArray(content) ? content
    : [new TextRun({ text: content, size: SZ, font: FONT })];
  return new Paragraph({
    children, bullet: { level: 0 },
    spacing: { line: LINE, after: 60 },
    alignment: AlignmentType.JUSTIFIED,
  });
}

let s1 = 0;
function h1(text) {
  s1 += 1;
  return new Paragraph({
    children: [new TextRun({ text: `${s1}. ${text}`, size: 24, bold: true, font: FONT })],
    spacing: { before: 165, after: 70, line: LINE },
    keepNext: true,
  });
}
function h2(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: SZ, bold: true, italics: true, font: FONT })],
    spacing: { before: 120, after: 60, line: LINE },
    keepNext: true,
  });
}

let tblN = 0, figN = 0;
function tableCaption(text) {
  tblN += 1;
  return new Paragraph({
    children: [new TextRun({ text: `Table ${tblN}: ${text}`, size: SZ_CAP, bold: true, font: FONT })],
    spacing: { before: 140, after: 70, line: 240 },
    keepNext: true,
  });
}
function figCaption(text) {
  figN += 1;
  return new Paragraph({
    children: [new TextRun({ text: `Figure ${figN}: ${text}`, size: SZ_CAP, font: FONT })],
    spacing: { before: 70, after: 140, line: 240 },
    alignment: AlignmentType.CENTER,
  });
}
function figure(path, widthPt, ow, oh) {
  const w = Math.round(widthPt * (96 / 72));
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 140, after: 40 },
    children: [new ImageRun({
      type: "png", data: fs.readFileSync(path),
      transformation: { width: w, height: Math.round(w * (oh / ow)) },
    })],
  });
}

function cell(t, { header = false, width, align = AlignmentType.LEFT } = {}) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.DXA } : undefined,
    shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: "D9D9D9" } : undefined,
    margins: { top: 25, bottom: 25, left: 70, right: 70 },
    children: [new Paragraph({
      alignment: align, spacing: { after: 0, line: 230 },
      children: [new TextRun({ text: String(t), bold: header, size: SZ_CAP, font: FONT })],
    })],
  });
}
function table(header, rows, cw, aligns) {
  const al = aligns || cw.map((_, i) => (i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER));
  return new Table({
    width: { size: cw.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: cw,
    rows: [
      new TableRow({
        tableHeader: true,
        children: header.map((t, i) => cell(t, { header: true, width: cw[i], align: AlignmentType.CENTER })),
      }),
      ...rows.map((r) => new TableRow({
        children: r.map((t, i) => cell(t, { width: cw[i], align: al[i] })),
      })),
    ],
  });
}

const C = [];
const A = (...xs) => C.push(...xs);

// ---------------- HEADER BLOCK ----------------
const ctr = (t, size, o = {}) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: o.after === undefined ? 50 : o.after, line: 250 },
  children: [new TextRun({ text: t, size, font: FONT, bold: o.bold, italics: o.italics })],
});

A(ctr("S P JAIN SCHOOL OF GLOBAL MANAGEMENT · DUBAI", 20, { bold: true, after: 30 }));
A(ctr("Master of Artificial Intelligence in Business — Research Project Report", 20, { italics: true, after: 170 }));
A(ctr("Complaint Routing at a Bank: A Cost-Aware Comparison of a Classical", 28, { bold: true, after: 20 }));
A(ctr("Text Classifier and Zero-Shot Large Language Models", 28, { bold: true, after: 110 }));
A(ctr("Shaik Wajid Ali (AM25DXB013) · wajid.am25dxb013@spjain.org", 20, { after: 25 }));
A(ctr("Supervisor: Dr. Debashis Guha · debashis.guha@spjain.org", 20, { after: 25 }));
A(ctr("December 2026", 20, { after: 170 }));

A(new Paragraph({
  spacing: { line: LINE, after: 160 },
  alignment: AlignmentType.JUSTIFIED,
  indent: { left: 340, right: 340 },
  children: [
    new TextRun({ text: "Abstract—", bold: true, italics: true, size: 20, font: FONT }),
    new TextRun({
      text: "A bank must route every written complaint to the product team that handles it. This report compares a TF-IDF and logistic regression classifier against two zero-shot large language models on one sealed test set of 2,000 CFPB consumer complaints. Unlike prior comparisons, the classifier's cost includes measured human labelling time — 46.0 seconds per complaint, priced at published US bank wages — so the two options are compared at the point where their total costs cross. The classifier reaches 0.869 accuracy and 0.698 macro F1 at 100,000 labels against 0.832 and 0.742 for the stronger model. The two break-even points point in opposite directions: on accuracy the classifier overtakes both models within a few thousand labels, while on macro F1 it never matches the stronger model at any size measured. A paired bootstrap separates the accuracy result but not the macro F1 result. A blind audit of 203 disagreements finds the consumer's own label wrong about as often as the model's.",
      size: 20, font: FONT,
    }),
  ],
}));

// ---------------- 1. INTRODUCTION ----------------
A(h1("Introduction and Research Questions"));
A(p("A large retail bank receives thousands of written complaints daily, each of which must reach the product team able to resolve it. Misrouting costs time and, in regulated markets, statutory response deadlines. Two families of solution exist and they fail in opposite directions. A supervised classifier is almost free to run once trained but cannot begin without labelled examples that cost staff time to produce. A large language model (LLM) prompted with the category list needs no labelled history and works on a new product category immediately, but charges for every complaint it routes, indefinitely."));
A(p([
  run("The useful question is therefore not which is more accurate in the abstract, but "),
  ital("where the two cross"),
  run(". Three questions follow, all evaluated on one sealed test set: "),
  bold("RQ1 "), run("how accurate is each approach, overall and with every category weighted equally; "),
  bold("RQ2 "), run("what does each cost per 1,000 complaints once labelling cost is included rather than assumed; "),
  bold("RQ3 "), run("how many labelled examples does the classifier need before it matches the LLM?"),
]));
A(p([
  bold("Contribution. "),
  run("Learning curves, annotation budgeting and benchmark-label auditing all have precedents. What this work adds is their combination on the CFPB corpus: a break-even analysis in which the classifier's cost uses "),
  ital("measured"),
  run(" labelling time, together with a blind audit of the reference labels the comparison treats as ground truth."),
]));
A(p([
  bold("Related work. "),
  run("Vajjala's survey [3] reports that zero-shot LLMs are competitive on subjective tasks but trained models continue to lead on topic classification, where the label set is an administrative taxonomy — which describes complaint routing exactly. Bucher and Martini [5] reach a stronger version of the same conclusion but compare on accuracy without pricing annotation. The cost-aware model-selection work of [4] prices inference but takes the labelled corpus as given; this report inverts that emphasis, since inference price can be looked up whereas labelling cost cannot. Work on the CFPB corpus has largely pursued downstream prediction such as monetary relief [6] rather than routing, and rarely states the export window — which Section 2 shows is enough to change the task."),
]));

// ---------------- 2. DATA ----------------
A(h1("Data"));
A(p("The source is the CFPB Consumer Complaint Database narratives archive [1]. Following the brief, only complaints received after August 2023 are kept, because the CFPB revised its product taxonomy then, and only complaints carrying a published narrative, since the narrative is the model input. The window is September 2023 to August 2026: 17 exports holding 13,495,502 complaints, of which 2,323,440 carry a narrative. Median narrative length is 114 words, 90th percentile 357, maximum 6,617."));
A(p([
  bold("Two defects were found and corrected, both of which would have failed silently. "),
  run("Sixteen exports write dates in ISO form while the August 2026 export is day-first; parsing under one assumed format raises no error and instead nulls the mismatched dates, dropping a month. Format is therefore detected per file. Separately, an initial extraction ran twice, duplicating every file; loaded as-is, the same complaint could have entered both the training pool and the test set, inflating every score."),
]));
A(h2("The category mix depends on the export window"));
A(p("The most consequential property of this archive is that the same source, filtered by the same code, presents a different problem depending on the exports used. Over the six exports from March to August 2026, credit reporting is 4.10% of complaints and the majority-class accuracy is 0.318. Over the full window used here, credit reporting is 71.7% and the majority baseline rises to 0.719. This changes what accuracy means, changes which confusion dominates, and makes published CFPB results hard to compare unless they state their range."));

A(tableCaption("Category distribution and test-set counts, September 2023 to August 2026"));
A(table(
  ["Category", "Complaints", "Share", "Test n", "Category", "Complaints", "Share", "Test n"],
  [
    ["Credit reporting", "1,665,304", "71.68%", "1,437", "Vehicle loan/lease", "27,387", "1.18%", "25"],
    ["Debt collection", "222,885", "9.59%", "183", "Student loan", "26,804", "1.15%", "25"],
    ["Checking/savings", "110,963", "4.78%", "101", "Payday/personal loan", "18,797", "0.81%", "18"],
    ["Credit card", "109,519", "4.71%", "92", "Prepaid card", "10,286", "0.44%", "11"],
    ["Money transfer", "87,880", "3.78%", "70", "Debt/credit mgmt.", "5,584", "0.24%", "7"],
    ["Mortgage", "38,031", "1.64%", "31", "Total", "2,323,440", "100%", "2,000"],
  ],
  [1300, 1000, 750, 600, 1350, 1000, 750, 600]
));

A(h2("Splits"));
A(p([
  run("The test set is 2,000 complaints drawn uniformly at random with a fixed seed; a development set of 200 was drawn the same way; the remaining 2,321,240 form the training pool. "),
  bold("The SHA-256 checksums of all three splits were committed to version control before any model was built or scored, "),
  run("so no result here could have been produced by redrawing a more favourable test set. An earlier test set had been drawn stratified on product; the brief specifies a random draw, so it was redrawn and the stratified version archived. The cost is visible in Table 1: only six of eleven categories have at least 30 test complaints and the smallest has seven, where one complaint changing status moves that category's F1 by roughly 14 points. Per-category results are therefore always reported with their test counts. The 200 prompt-development complaints and eleven complaints read while describing the data were excluded from the draws to prevent leakage."),
]));

// ---------------- 3. METHODOLOGY ----------------
A(h1("Methodology"));
A(h2("Measures"));
A(p([
  bold("Macro F1 is the primary measure, with accuracy alongside. "),
  run("With one category at 71.7% of the test set, accuracy is dominated by it: a model perfect on credit reporting and useless elsewhere still scores 0.717. Macro F1, the unweighted mean of the eleven per-category F1 scores, gives a rare category the same weight as a common one, which is what the bank's decision turns on. Because five categories are thin, a secondary macro F1 over the six categories with n≥30 is reported throughout; Section 4 shows the two disagree enough to reverse the ranking."),
]));
A(h2("Method A — TF-IDF with logistic regression"));
A(p("Narratives are converted to TF-IDF features over word unigrams and bigrams (min document frequency 2, sublinear scaling, 200,000 features) and a multinomial logistic regression with balanced class weights is fitted. Eight training sizes were used — 100, 500, 2,000, 10,000, 20,000, 30,000, 50,000 and 100,000 — with the three smallest repeated over three random draws so that sampling variation is visible rather than hidden. The confusion matrix and per-category scores come from the largest size, fixed in advance; selecting the best-scoring run instead would have been a real look at the test set."));
A(h2("Method B — zero-shot LLMs"));
A(p("Two models from one provider were used, as the brief requires one cheap and one capable: gemini-3.5-flash-lite and gemini-3.8-flash, both at temperature zero and their lowest reasoning setting, since reasoning tokens bill at the output rate and the task is single-label assignment. The prompt lists the eleven categories with one-line descriptions and asks for the category name alone. Responses are checked for an exact match and anything else is scored wrong, never silently repaired: Flash-Lite gave one invalid answer out of 2,000 and Flash none."));
A(p([
  bold("Prompt discipline. "),
  run("Prompt design used the 200-complaint development set only. An acceptance rule was written down "),
  ital("before"),
  run(" any revision was run: adopt a version only if development macro F1 improves by ≥0.02 on both models with no accuracy drop on either. Version v2 passed (+0.045 Flash-Lite, +0.043 Flash). A third version raised Flash-Lite by 0.021 but lowered Flash by 0.065 and its accuracy by 0.030, so it was rejected and v2 retained, hashed, frozen and run once against the test set."),
]));
A(h2("Labelling cost and break-even"));
A(p([
  bold("Labelling cost was measured, not assumed. "),
  run("Fifty complaints drawn at random were labelled on a timed page that counted only active time and hid the consumer's label: mean 46.0 seconds, median 25.9, at 192 words per minute. The mean is used for headline figures because cost is a total over every complaint; the median is carried as a sensitivity. An earlier trial was discarded because 22 of its 50 answers arrived faster than 500 words per minute, which is faster than the text can be read. Wages are US BLS May 2025 means for depository credit intermediation [9]: $24.01/hour for Customer Service Representatives (main case) and $46.79 for Compliance Officers (high case). These exclude benefits and overhead, so the figures are conservative in the LLMs' favour. Labelling therefore costs $307 per 1,000 labels in the main case, $598 in the high case, and $173 at the median time."),
]));
A(p("The break-even size is the first measured training size at which Method A reaches the LLM's score and stays at or above it at every larger size. It is reported as a measured bracket, with a log-linear interpolation always labelled as interpolated, and each break-even is converted to the number of complaints the same money would route through that LLM. Significance is assessed by a paired bootstrap: 10,000 resamples of the 2,000 test complaints under a fixed seed, the same resample applied to all three methods so differences are paired."));

// ---------------- 4. RESULTS ----------------
A(h1("Results"));
A(tableCaption("Accuracy, macro F1, cost and speed on the same 2,000-complaint test set"));
A(table(
  ["Method", "Labels", "Accuracy", "Macro F1", "Cost per 1,000", "Sec/1,000"],
  [
    ["Majority-class baseline", "0", "0.7185", "—", "—", "—"],
    ["Method A", "100", "0.7543", "0.2099", "$31 once", "0.06"],
    ["Method A", "500", "0.8180", "0.3719", "$153 once", "0.07"],
    ["Method A", "2,000", "0.8370", "0.5011", "$614 once", "0.08"],
    ["Method A", "10,000", "0.8650", "0.6577", "$3,070 once", "0.08"],
    ["Method A", "30,000", "0.8665", "0.6899", "$9,200 once", "0.10"],
    ["Method A", "50,000", "0.8690", "0.6913", "$15,300 once", "0.10"],
    ["Method A", "100,000", "0.8685", "0.6976", "$30,700 once", "0.09"],
    ["Gemini Flash-Lite", "0", "0.7600", "0.6682", "$0.228 each time", "857"],
    ["Gemini Flash", "0", "0.8315", "0.7417", "$0.910 each time", "2,858"],
  ],
  [2150, 900, 1150, 1100, 1750, 950]
));
A(p("Method A figures at 100, 500 and 2,000 labels are means of three draws; its cost is the one-off labelling cost at the main wage, while the LLM cost is charged on every complaint routed, without end. The learning curve flattens sharply: macro F1 rises from 0.2099 at 100 labels to 0.6577 at 10,000, then gains only 0.040 across the next 90,000 and 0.0063 from 50,000 to 100,000. Beyond roughly 10,000 labels a bank buys very little for substantial further expenditure. The two LLMs agree with each other on 88.1% of test complaints; Flash costs nearly four times Flash-Lite because its published prices are higher and it consumes roughly 94 reasoning tokens per complaint, billed at the output rate."));

A(h2("The central result: two break-even points that disagree"));
A(tableCaption("Break-even points — labelled examples Method A needs to match each LLM"));
A(table(
  ["Measure and model", "Bracket", "Reported as", "Labelling cost", "Equivalent volume"],
  [
    ["Accuracy vs Flash-Lite", "100–500", "just above 100", "$153", "673,000 complaints"],
    ["Accuracy vs Flash", "500–2,000", "around 2,000", "$614", "674,000 complaints"],
    ["Macro F1 vs Flash-Lite", "20,000–30,000", "20,000–30,000", "$9,200", "40.4 million complaints"],
    ["Macro F1 vs Flash", "none to 100,000", "not matched", "—", "—"],
  ],
  [2250, 1500, 1500, 1500, 2356]
));
A(p([
  bold("On accuracy the classifier overtakes both models early. "),
  run("It passes Flash-Lite just above 100 labels, though the model sits only 0.0057 above the mean at 100 — less than half the spread of those three draws — so no point inside the bracket can be pinned down. It passes Flash around 2,000 labels. "),
  bold("The qualifier matters: "),
  run("the mean at 2,000 is 0.8370 against Flash's 0.8315, but the three draws were 0.8335, 0.8295 and 0.8480, and the second fell below Flash. A bank labelling 2,000 complaints can expect to match Flash on accuracy; it cannot be certain of it."),
]));
A(p([
  bold("On macro F1 the classifier never matches the stronger model. "),
  run("Its point estimate stays below Flash at every size measured. It does pass Flash-Lite between 20,000 and 30,000 labels, at roughly $9,200 of labelling — the same money that would route about 40 million complaints through Flash-Lite. Against Flash the curve has flattened: doubling from 50,000 to 100,000 adds 0.0063 and leaves the estimate 0.044 below. The near-identical equivalent volumes in the two accuracy rows are a coincidence: Flash costs 3.99 times Flash-Lite and its bracket ends at four times the labels, so the factors cancel."),
]));

A(figure(R + "decision_chart.png", 335, 2098, 1196));
A(figCaption("Method A's macro F1 against labelled examples (log scale), with min-max bars for the three draws at the smallest sizes and the LLMs as horizontal lines. The top axis gives the one-off labelling cost of each training size. The gap to Flash at 100,000 labels is dashed because it is suggestive rather than established."));

A(h2("Per-category performance and statistical significance"));
A(p([
  run("Flash's macro F1 advantage comes entirely from the five smallest categories, where it beats Method A in every one but a tie on prepaid card. "),
  bold("Among the six categories with at least 30 test complaints the ranking reverses: Method A scores 0.7972 against Flash's 0.7818. "),
  run("The LLM's advantage is concentrated in categories measured on 7 to 25 complaints — 86 of 2,000 — which is where measurement is weakest. The clearest well-measured gap runs the other way: on debt collection (n=183) Method A scores 0.7356 against 0.5277 for Flash and 0.4478 for Flash-Lite, because both LLMs send many credit-reporting complaints that mention a debt to debt collection instead (250 for Flash-Lite, 161 for Flash, against 75 for Method A). The classifier has learned the boundary as consumers draw it; the LLMs apply their own reading of the category names."),
]));

A(tableCaption("Paired bootstrap, 10,000 resamples. Method A is the 100,000-label model"));
A(table(
  ["Paired difference", "Point estimate", "95% interval", "Share ahead"],
  [
    ["Flash − A, macro F1, all 11", "+0.0440", "−0.0014 to +0.0936", "97.1%"],
    ["Flash − A, macro F1, 6 large", "−0.0154", "−0.0416 to +0.0117", "12.9%"],
    ["Flash − A, accuracy", "−0.0370", "−0.0540 to −0.0205", "0.0%"],
    ["A − Flash-Lite, macro F1, all 11", "+0.0295", "−0.0169 to +0.0754", "89.2%"],
    ["A − Flash-Lite, accuracy", "+0.1085", "+0.0905 to +0.1270", "100.0%"],
  ],
  [3100, 1600, 2200, 2206]
));
A(bullet([bold("Accuracy is established. "), run("Method A is ahead of Flash in every one of 10,000 resamples, and of Flash-Lite in every one. Neither ranking reverses once.")]));
A(bullet([bold("The macro F1 gap is not. "), run("Flash leads in 97.1% of resamples but the interval includes zero, missing it by 0.0014, and the sign flips in 2.9%. Both “Flash wins” and “no difference” overstate the evidence; the honest description is suggestive but not established.")]));
A(bullet([bold("On well-measured categories there is no separation at all "), run("between Method A and Flash. Against Flash-Lite, Method A is clearly ahead on every measure.")]));
A(p("These intervals reflect only test-set composition, not which training complaints Method A drew nor variation across repeated LLM runs."));

A(h2("Sensitivity"));
A(p("Every cost figure rests on a 46.0-second mean over 50 complaints. The band from the median time at the main wage to the mean at the high wage — $173 to $598 per 1,000 labels — is a better guide than any point estimate, and the conclusion holds across it. The stronger model's prices double on 1 January 2027, which would halve every equivalent-volume figure in Table 3. Repeating the comparison on the six-month window gives a different answer again: there Method A's macro F1 was still rising at 50,000 labels and had already passed both LLMs — the same method, code and prompt produce a different break-even on a different window of the same archive."));

// ---------------- 5. ERROR ANALYSIS ----------------
A(h1("Error Analysis: Auditing the Reference Labels"));
A(p("Every score above treats the consumer's chosen product as correct. Consumers select that category themselves and are not experts in the regulator's taxonomy, so when a model disagrees it is not safe to assume the model is wrong. A sample of 203 disagreements, drawn at random within method and presented in one randomly ordered blind queue, was adjudicated against a rubric fixed and committed beforehand."));
A(p([
  bold("The review carried out was not the review planned, and the difference is disclosed in full. "),
  run("Items 1–20 were adjudicated by hand; items 21–203 were adjudicated with assistance from Gemini. The timing logs revealed this before any unblinding — those items were answered at roughly one every ten seconds regardless of length, while hand-reviewed items took 14 to 201 seconds and scaled with length. "),
  bold("This is a conflict of interest, because Gemini is Method B. "),
  run("The method key was never opened, so the review stayed blind as to source; the risk is a general lean, not knowledge of which model produced each label. To measure it, 45 of the 183 assisted items were drawn at random and re-adjudicated by hand on a blind page. Agreement was 37/45 (82.2%), Cohen's κ = 0.74. The self-favouring hypothesis predicts the assisted verdicts would choose “the model was wrong” less often than a human; they chose it "),
  ital("more"),
  run(" often, 19 against 15. The specific concern is not supported, though 45 items cannot exclude other biases."),
]));

A(tableCaption("Verdicts on 203 sampled disagreements, and the resulting adjusted accuracy"));
A(table(
  ["Verdict", "Items", "Share (95% CI)", "Method", "Measured", "Adjusted range"],
  [
    ["The model was wrong", "72", "35.5% (29.2–42.3)", "Method A (100k)", "0.8685", "0.921 – 0.958"],
    ["The consumer's label was wrong", "65", "32.0% (26.0–38.7)", "Gemini Flash", "0.8315", "0.899 – 0.942"],
    ["Genuinely two products", "49", "24.1% (18.8–30.5)", "Gemini Flash-Lite", "0.7600", "0.827 – 0.877"],
    ["Insufficient information", "17", "8.4% (5.3–13.0)", "", "", ""],
  ],
  [2400, 700, 1850, 1600, 1100, 1456]
));

A(p([
  bold("In only about a third of disagreements was the model clearly wrong. "),
  run("In another third the consumer had chosen the wrong category, and in a quarter the complaint genuinely concerned two products so no single label is correct. The fourth row records a second disclosed deviation: at 8.4% the flagged share exceeds the pre-registered 5% trigger that required the rubric to be revised and the items re-reviewed. It is instead reported as a fourth category, because the reviewers' notes describe very short or heavily redacted complaints naming neither product, which a revised rubric could not resolve. Splitting by source, Flash-Lite is at fault in 43.3% of its disagreements against 26.7% for Flash and 23.3% for Method A: the cheap model's errors are more often genuine model errors, not disagreements with a label that was itself wrong."),
]));
A(p("Applying each method's verdict shares to all its test disagreements gives the adjusted ranges above: every method is better than measured by roughly 5 to 12 points and the ranking is unchanged, so the accuracy break-evens stand. The estimate adjusts only disagreements and rests on 60 to 90 items per method; substituting the 45 hand verdicts moves any share by at most 3.4 points. The wider implication is that the CFPB consumer label is a noisy reference, concentrated on the credit-reporting against debt-collection boundary, so any study reporting a single accuracy figure against it measures something noisier than it appears."));

// ---------------- 6. DISCUSSION ----------------
A(h1("Discussion and Recommendation"));
A(p([
  bold("Recommendation. "),
  run("Label approximately 2,000 past complaints and train the classifier. At that size its mean accuracy over three draws (0.8370) matches the stronger LLM's 0.8315, and once trained it costs essentially nothing to run against a per-complaint charge that never ends. Labelling 2,000 complaints costs roughly $614 at the main wage — the same money that would route about 674,000 complaints through that model."),
]));
A(p([
  bold("Two qualifications must travel with that recommendation. "),
  run("First, at 2,000 labels the match is expected rather than assured: one of three draws fell marginally below Flash. The classifier's decisive advantage — the one that held in all 10,000 bootstrap resamples — is measured at 100,000 labels, where it scores 0.8685 against 0.8315. A bank labelling 2,000 complaints should expect parity, not that margin; labelling further widens the margin rather than changing the answer. Second, on rare categories the evidence does not separate the two methods at all, so if rare-category accuracy is critical both should be run on a sample of the bank's own complaints before committing."),
]));
A(p("The decision should be made per category rather than per institution. For a category with more than roughly 2,000 labelled examples the classifier is the economical choice. For a newly launched category with no history the LLM is the only option that works immediately and should be used until examples accumulate — a genuine strength that no break-even figure captures, since the zero-shot approach has no cold-start problem at all. A hybrid of this kind was not tested here and is offered as reasoning, not as a finding."));

A(h2("Limitations"));
A(bullet([bold("The corpus is closed. "), run("Narrative publication ended in August 2026 and had fallen below 4% of complaints from January 2026, so these results cannot be refreshed and recent months are thinly represented.")]));
A(bullet([bold("US data and wages. "), run("The break-even in labels may transfer approximately to a bank elsewhere; the break-even in dollars will not.")]));
A(bullet([bold("The error analysis is mostly model-assisted. "), run("183 of 203 adjudications used the system under test. The 45-item audit found no self-favouring pattern but cannot exclude other bias, and there is no second human rater.")]));
A(bullet([bold("Costs rest on 50 timed complaints "), run("from one person, 84% of them credit reporting, so the figure mostly measures that kind of complaint; wages exclude benefits and overhead.")]));
A(bullet([bold("Five of eleven categories have fewer than 30 test complaints, "), run("yet macro F1 weights them equally with the largest; training sizes above 2,000 rest on single draws.")]));
A(bullet([bold("One prompt, one provider, one date, one classical architecture. "), run("Transformer fine-tuning might shift the macro F1 break-even and was excluded by scope.")]));

// ---------------- 7. CONCLUSION ----------------
A(h1("Conclusion"));
A(p("The break-even point is not a single number. On accuracy, the classifier overtakes the cheap LLM within a few hundred labels and matches the stronger one at around 2,000 — a crossing worth roughly $614 of labelling against the 674,000 complaints that money would otherwise route. On macro F1 it does not match the stronger model at any size up to 100,000 labels. A paired bootstrap establishes the accuracy result in every one of 10,000 resamples while leaving the macro F1 gap suggestive but not established, and shows no separation at all on the six categories measured well enough to trust."));
A(p("A secondary finding concerns the benchmark: in a blind audit the consumer's own label was wrong about as often as the model was, so absolute accuracy on this corpus understates every method by roughly 5 to 12 points. A third, methodological, finding is that the composition of this archive depends so heavily on the export window that the same code and prompt produce a different ranking on a six-month window than on a three-year one — a caution to the wider literature."));
A(p("For practice: choose by category, not by method. Where labelled history exists the trained classifier is both more accurate on the complaints that dominate the queue and vastly cheaper to run. Where it does not, the LLM works from the first complaint, and no break-even arithmetic substitutes for that. Further work should repeat the large training sizes with multiple draws, add a fine-tuned transformer, and repeat the adjudication by hand with two independent raters."));

// ---------------- REFERENCES ----------------
A(new Paragraph({
  children: [new TextRun({ text: "References", size: 24, bold: true, font: FONT })],
  spacing: { before: 200, after: 90, line: LINE },
  keepNext: true,
}));
[
  "Consumer Financial Protection Bureau, “CFPB Consumer Complaint Database narratives archive,” FOIA Electronic Reading Room, 2026.",
  "Consumer Financial Protection Bureau, “Consumer Complaint Database: field reference,” 2026.",
  "S. Vajjala, “Text classification in the LLM era: where do we stand?” arXiv:2502.11830, 2026.",
  "“Cost-aware model selection for text classification: multi-objective trade-offs between fine-tuned encoders and LLM prompting in production,” arXiv:2602.06370, 2026.",
  "M. J. J. Bucher and M. Martini, “Fine-tuned ‘small’ LLMs (still) significantly outperform zero-shot generative AI models in text classification,” arXiv:2406.08660, 2025.",
  "“From complaint narratives to monetary relief: a hybrid machine learning framework for CFPB consumer complaints,” arXiv:2606.22664, 2026.",
  "F. Pedregosa et al., “Scikit-learn: machine learning in Python,” J. Machine Learning Research, vol. 12, pp. 2825–2830, 2011.",
  "B. Efron and R. J. Tibshirani, An Introduction to the Bootstrap. New York: Chapman and Hall, 1993.",
  "U.S. Bureau of Labor Statistics, “Occupational employment and wage statistics, May 2025: depository credit intermediation (NAICS 5220A1),” 2026.",
  "Google, “Gemini API pricing,” Google AI for Developers, accessed 16 Nov. 2026.",
  "J. Cohen, “A coefficient of agreement for nominal scales,” Educational and Psychological Measurement, vol. 20, no. 1, pp. 37–46, 1960.",
].forEach((r, i) => A(new Paragraph({
  spacing: { line: 215, after: 20 },
  indent: { left: 360, hanging: 360 },
  alignment: AlignmentType.JUSTIFIED,
  children: [new TextRun({ text: `[${i + 1}]\t${r}`, size: SZ_CAP, font: FONT })],
})));

A(p([ital("Full code, data-preparation scripts, raw per-complaint predictions, timing logs, adjudication records and the complete 49-page report are in the project repository: github.com/Wajidalishaik09/complaint-routing-llm-vs-classifier")], { after: 0 }));

// ---------------- DOC ----------------
const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: SZ } } } },
  sections: [{
    properties: { page: { size: PAGE, margin: MARGIN, pageNumbers: { formatType: NumberFormat.DECIMAL } } },
    footers: { default: new Footer({ children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: SZ_CAP, font: FONT })],
    })] }) },
    children: C,
  }],
});
Packer.toBuffer(doc).then((b) => {
  fs.writeFileSync("/home/claude/report6/Report_6page.docx", b);
  console.log("written", b.length, "bytes;", tblN, "tables,", figN, "figures");
});
