const A4 = require("./acad.js");
const {
  Packer, AlignmentType, PageBreak, Paragraph, TextRun,
  p, run, bold, ital, bullet,
  chapter, h2, h3, resetHeadings, headings,
  table, tableCaption, figure, figCaption, resetCaptions, figures, tables,
  titleLine, tocLine, buildDoc, TEXT_W,
} = A4;
const fs = require("fs");
const R = "/home/claude/complaint-routing-llm-vs-classifier/results/";
const OUT = "/home/claude/report/";

resetHeadings(); resetCaptions();

// Page numbers resolved on the second pass.
let PAGES = {};
try { PAGES = JSON.parse(fs.readFileSync(OUT + "toc_pages.json", "utf8")); } catch (e) { PAGES = {}; }
const pg = (k) => (PAGES[k] !== undefined ? PAGES[k] : "–");

// ======================= TITLE PAGE =======================
const titlePage = [
  titleLine("S P JAIN SCHOOL OF GLOBAL MANAGEMENT", 24, { bold: true, before: 600, after: 60 }),
  titleLine("Dubai · Mumbai · Singapore · Sydney", 22, { italics: true, after: 900 }),

  titleLine("COMPLAINT ROUTING AT A BANK:", 32, { bold: true, after: 60 }),
  titleLine("A COST-AWARE COMPARISON OF A CLASSICAL TEXT CLASSIFIER", 32, { bold: true, after: 60 }),
  titleLine("AND ZERO-SHOT LARGE LANGUAGE MODELS", 32, { bold: true, after: 900 }),

  titleLine("A Research Project Report submitted in partial fulfilment", 24, { after: 40 }),
  titleLine("of the requirements of the degree of", 24, { after: 40 }),
  titleLine("Master of Artificial Intelligence in Business (MAIB)", 24, { bold: true, after: 900 }),

  titleLine("Submitted by", 24, { italics: true, after: 60 }),
  titleLine("SHAIK WAJID ALI", 28, { bold: true, after: 40 }),
  titleLine("Student ID: AM25DXB013", 24, { after: 40 }),
  titleLine("wajid.am25dxb013@spjain.org", 24, { after: 700 }),

  titleLine("Under the supervision of", 24, { italics: true, after: 60 }),
  titleLine("DR. DEBASHIS GUHA", 28, { bold: true, after: 40 }),
  titleLine("Director, Master of Artificial Intelligence in Business", 24, { after: 30 }),
  titleLine("Chair, Centre for Research on Technology in Business", 24, { after: 30 }),
  titleLine("debashis.guha@spjain.org", 24, { after: 700 }),

  titleLine("Dubai, United Arab Emirates", 24, { after: 40 }),
  titleLine("December 2026", 24, { bold: true }),
];

// ======================= FRONT MATTER =======================
const fm = [];
const F = (...xs) => fm.push(...xs);

// --- Declaration ---
F(...chapter("Declaration", { unnumbered: true, noBreak: true }));
F(p("I, Shaik Wajid Ali, student of the Master of Artificial Intelligence in Business programme at S P Jain School of Global Management (Student ID AM25DXB013), hereby declare that this research project report entitled “Complaint Routing at a Bank: A Cost-Aware Comparison of a Classical Text Classifier and Zero-Shot Large Language Models” is my own work, carried out under the supervision of Dr. Debashis Guha."));
F(p("All data used in this study is drawn from the publicly available Consumer Financial Protection Bureau Consumer Complaint Database narratives archive. All sources consulted have been acknowledged and cited. The code, data-preparation scripts, intermediate results and logs supporting every figure reported here are retained in a version-controlled repository, with commits timestamped as the work proceeded."));
F(p("Where the execution of this project departed from its pre-registered design, those departures are disclosed explicitly in the body of this report rather than omitted. These include the redrawing of the test set, the discarding of a first labelling trial, the exceeding of a pre-registered threshold in the error analysis, and — most substantially — the use of model assistance during the error-analysis adjudication, which is reported in Section 6.3 together with the audit conducted to measure its effect."));
F(p("This work has not been submitted previously, in whole or in part, for the award of any other degree or qualification.", { after: 500 }));
F(p("Signature: ______________________________", { after: 200, align: AlignmentType.LEFT }));
F(p("Name: Shaik Wajid Ali", { after: 100, align: AlignmentType.LEFT }));
F(p("Date: ______________________", { align: AlignmentType.LEFT }));

// --- Acknowledgements ---
F(...chapter("Acknowledgements", { unnumbered: true }));
F(p("I am grateful to Dr. Debashis Guha, Director of the Master of Artificial Intelligence in Business programme and Chair of the Centre for Research on Technology in Business at S P Jain School of Global Management, who proposed this research problem and supervised the work. His insistence that the project be framed as a cost decision rather than an accuracy contest shaped its central contribution, and his instruction to widen the data window from six months to three years changed the result materially — a point taken up in Section 5.8."));
F(p("I thank the United States Consumer Financial Protection Bureau for publishing the complaint narratives archive, without which this study would not have been possible, and the United States Bureau of Labor Statistics for the published wage data on which the cost analysis rests."));
F(p("I also thank the faculty and staff of S P Jain School of Global Management, Dubai, for their instruction throughout the programme, and my family for their support during it."));

// --- Abstract ---
F(...chapter("Abstract", { unnumbered: true }));
F(p("A bank receiving thousands of written complaints each day must route every one of them to the product team able to resolve it. Two families of solution are available and they fail in opposite directions: a supervised classifier is almost free to run but cannot begin without labelled training examples that cost staff time to produce, while a large language model needs no labelled history but charges for every complaint it routes, indefinitely. The operationally useful question is therefore not which is more accurate in the abstract, but where the two cross."));
F(p("This study compares a TF-IDF and logistic regression classifier against two zero-shot large language models on a single sealed test set of 2,000 complaints drawn at random from three years of the Consumer Financial Protection Bureau narratives archive. The distinguishing feature of the design is that the classifier's cost includes measured human labelling time rather than an assumed figure: labelling was timed at 46.0 seconds per complaint and priced at published United States bank wages, giving approximately 307 US dollars per 1,000 labels."));
F(p("The classifier reaches 0.869 accuracy and 0.698 macro F1 at 100,000 labelled examples, against 0.832 and 0.742 for the stronger language model. The central finding is that the break-even point is not a single number: on accuracy the classifier overtakes both language models within a few thousand labels, whereas on macro F1, which weights all eleven product categories equally, it does not match the stronger model at any training size measured. A paired bootstrap over 10,000 resamples establishes the accuracy result in every resample while leaving the macro F1 difference suggestive but not statistically established, and shows no separation at all on the six categories with sufficient test data to measure reliably."));
F(p("A secondary contribution concerns the benchmark itself. A blind audit of 203 model-label disagreements found that the model was clearly at fault in only about a third of them; in a further third the consumer's own category selection was wrong, and in a quarter the complaint genuinely concerned two products. Absolute accuracy on this corpus therefore understates every method by roughly five to twelve percentage points."));
F(p([bold("Keywords: "), run("text classification, large language models, TF-IDF, logistic regression, cost-benefit analysis, break-even analysis, complaint routing, consumer finance, annotation cost, zero-shot learning, label quality")]));

// --- Table of Contents (populated on second pass) ---
F(...chapter("Table of Contents", { unnumbered: true }));
const TOC_ENTRIES = [
  ["Declaration", 1], ["Acknowledgements", 1], ["Abstract", 1],
  ["Table of Contents", 1], ["List of Figures", 1], ["List of Tables", 1],
  ["List of Abbreviations", 1],
];
TOC_ENTRIES.forEach(([t, l]) => F(tocLine(t, pg(t), l)));
const TOC_BODY_PLACEHOLDER = [];   // filled after body is built
F(new Paragraph({ children: [], spacing: { after: 0 } }));
const tocInsertIndex = fm.length;  // body headings are spliced in here

// --- List of Figures / Tables / Abbreviations placeholders ---
const lofIndex = () => fm.length;

// ======================= BODY =======================
const body = [];
const B = (...xs) => body.push(...xs);

// ---------------- CHAPTER 1 ----------------
B(...chapter("Introduction", { noBreak: true }));

B(h2("Background and Context"));
B(p("A large retail bank receives thousands of written complaints every day. Each complaint must reach the product team capable of resolving it: a mortgage complaint to the mortgage team, a card dispute to the cards team, a credit-report dispute to the credit-reporting team. Routing a complaint to the wrong team costs time, and in regulated markets it costs regulatory response deadlines, since the clock on a statutory response period does not pause while a complaint circulates internally."));
B(p("Historically this triage has been performed by staff reading each complaint. As complaint volumes have risen and as regulators have shortened response windows, automating the routing step has become an operational priority rather than a research curiosity. The task is a single-label text classification problem: given a free-text narrative written by a consumer, assign one of a fixed set of product categories."));
B(p("Two distinct families of solution are now available to a bank, and the choice between them is not primarily a choice about accuracy. A classical supervised classifier — term-frequency features with a linear model — is computationally trivial to run once trained, costing effectively nothing per complaint, but it cannot begin operating until someone has labelled a body of historical complaints to train it on. A large language model prompted with the category list requires no labelled history at all and can be deployed against a brand-new product category the day that category is created, but it levies a charge on every single complaint it processes, in perpetuity."));

B(h2("Problem Statement"));
B(p("The literature comparing these two families, surveyed in Chapter 2, consistently reports accuracy comparisons and consistently omits the quantity that determines which option a bank should actually choose. A classifier that is two percentage points more accurate than a language model is not obviously the better choice if obtaining it requires twenty thousand hand-labelled complaints; a language model that is marginally less accurate but requires no labelling at all may be the rational selection at low volumes and the irrational one at high volumes."));
B(p([
  run("The decision therefore turns on a quantity that is rarely measured: "),
  bold("how many labelled examples the classifier needs before it matches the language model, and what those labels cost relative to the language model's per-complaint price."),
  run(" Converting a model comparison into this form turns an academic result into an operational decision rule. That conversion is the problem this study addresses."),
]));

B(h2("Research Questions"));
B(p("This study answers three questions, all evaluated on a single sealed test set so that the three answers are mutually consistent:"));
B(bullet([bold("RQ1. "), run("How accurate is each approach at routing complaints, measured both overall and with every product category weighted equally?")]));
B(bullet([bold("RQ2. "), run("What does each approach cost per 1,000 complaints, once the cost of producing labelled training data is included rather than assumed away?")]));
B(bullet([bold("RQ3. "), run("How many labelled examples does the classifier require before it matches the language model, and what is that quantity of labels worth in language-model inference?")]));

B(h2("Objectives"));
B(p("The research questions decompose into the following objectives:"));
B(bullet("To construct a sealed, checksummed evaluation set from the CFPB narratives archive, fixed before any model is built, so that no reported result can have been produced by re-drawing a favourable test sample."));
B(bullet("To train a TF-IDF and logistic regression classifier at eight training sizes spanning three orders of magnitude, with repeated draws at the smallest sizes, so that the shape of the learning curve and its sampling variability are both visible."));
B(bullet("To evaluate two zero-shot large language models under a frozen prompt developed on a held-out development set, with the acceptance criterion for any prompt revision registered in advance."));
B(bullet("To measure, rather than assume, the human time required to label a complaint, and to price that time against published wage statistics."));
B(bullet("To locate the break-even training size on each evaluation measure and express it in monetary terms."));
B(bullet("To test whether the observed differences exceed sampling noise, using a paired bootstrap."));
B(bullet("To audit the reference labels themselves, in order to establish how much of the measured error is model error and how much is error in the benchmark."));

B(h2("Scope and Delimitations"));
B(p("Several boundaries are drawn deliberately and should be understood as part of the design rather than as oversights."));
B(p("The study concerns routing only. It does not attempt to predict complaint outcomes, monetary relief, timeliness of response, or consumer satisfaction, all of which are distinct prediction problems addressed elsewhere in the literature on this corpus."));
B(p("The classical method is restricted to TF-IDF features with logistic regression. Transformer fine-tuning, gradient-boosted trees over text features, and ensemble approaches are all plausible alternatives and all are excluded, because introducing them would change the question from “when is labelling worth its cost” to “which architecture is best”, and the former is the question the project brief poses."));
B(p("The language models are two from a single provider. Comparing providers would require either accepting different prompting conventions across providers or imposing a single convention that disadvantages some, and in either case the result would describe providers rather than the trained-versus-zero-shot trade-off under study."));
B(p("All data, taxonomy and wage figures are from the United States. The break-even expressed in labels may transfer approximately to a bank operating elsewhere; the break-even expressed in dollars will not."));

B(h2("Contribution"));
B(p("The individual components of this study each have precedents. Learning curves that plot performance against training-set size are standard. Framing annotation as an economic cost is established in the active-learning literature. Auditing the labels of a benchmark corpus has been done for several widely used datasets."));
B(p([
  run("The contribution claimed here is the combination of these applied to a specific operational decision on a specific corpus: a break-even analysis between a trained classifier and a zero-shot large language model in which the classifier's cost incorporates "),
  ital("measured"),
  run(" annotation time, accompanied by a blind audit of the reference labels that the comparison treats as ground truth. To the extent of the literature reviewed in Chapter 2, neither of these has been reported for the CFPB complaint corpus. That is the claim, and the study is careful throughout not to claim more than the evidence supports."),
]));

B(h2("Structure of This Report"));
B(p("Chapter 2 reviews the relevant literature and identifies the gap this study addresses. Chapter 3 describes the data source, the filtering decisions, the data-quality problems encountered and the construction of the evaluation splits. Chapter 4 sets out the methodology for both methods, the labelling-cost measurement and the statistical procedure. Chapter 5 presents the results, including the two break-even points that form the central finding. Chapter 6 reports the error analysis and the audit of the reference labels. Chapter 7 discusses what the results mean, states the decision rule, and enumerates the limitations and threats to validity. Chapter 8 concludes and proposes further work. Supporting material — category definitions, the frozen prompt, the complete results table, reproduction instructions and a consolidated log of disclosed deviations — appears in the appendices."));

// ---------------- CHAPTER 2 ----------------
B(...chapter("Literature Review"));
B(p("This chapter reviews four bodies of work: classical approaches to text classification, the performance of large language models on classification tasks, cost-aware model selection, and prior work on the CFPB corpus specifically. It closes by identifying the gap addressed by this study."));

B(h2("Classical Text Classification"));
B(p("Term-frequency–inverse-document-frequency (TF-IDF) weighting with a linear classifier remains a strong and widely deployed baseline for topic classification. The representation converts a document into a sparse vector in which each term's weight rises with its frequency in the document and falls with the number of documents containing it, so that terms discriminating between documents are weighted above terms common to all of them. Logistic regression over such features is convex, fits in seconds on hundreds of thousands of documents, and produces calibrated class probabilities usable for downstream routing confidence thresholds."));
B(p("The implementation used here follows the scikit-learn conventions documented in [7], including sublinear term-frequency scaling, which damps the influence of terms repeated many times within a single long narrative — a relevant property for a corpus whose longest complaint runs to 6,617 words."));
B(p("The principal limitation of the approach is well known: it has no access to word order or semantics beyond the n-gram window, and it cannot generalise to a category for which it has seen no training examples. The latter limitation is precisely the cold-start problem that motivates the comparison in this study."));

B(h2("Large Language Models for Text Classification"));
B(p("The arrival of instruction-following large language models made zero-shot classification practical: a model is given the category definitions in its prompt and asked to assign one, with no gradient updates and no labelled examples."));
B(p("Vajjala's survey of text classification in the large-language-model era [3] synthesises results across a range of tasks and reports a consistent pattern. Zero-shot large language models are competitive with, and sometimes superior to, trained supervised models on subjective tasks such as sentiment classification and stance detection, where the categories correspond to distinctions present in general language use. On topic classification, where the label set is an administrative taxonomy defined by a particular organisation, trained supervised models continue to lead."));
B(p("Complaint routing falls firmly in the second category. The eleven CFPB product categories are a regulatory taxonomy, and the boundary between “credit reporting” and “debt collection” — which Chapter 5 shows to be the dominant source of error for every method tested — is a distinction drawn by the regulator rather than by ordinary language. A model reasoning from the category names alone has no way to know where the regulator placed that boundary."));
B(p("Bucher and Martini [5] reach a stronger version of the same conclusion under controlled comparison, reporting that fine-tuned smaller models significantly outperform zero-shot generative models on text classification tasks. Their study, however, compares on accuracy and does not price the annotation that the fine-tuned model consumed, which is the gap this study addresses."));

B(h2("Cost-Aware Model Selection"));
B(p("A smaller body of work treats model selection as an economic rather than purely statistical decision. The closest antecedent to the present study is the cost-aware model-selection work of [4], which frames the choice between a fine-tuned encoder and large-language-model prompting as a multi-objective trade-off in a production setting, explicitly incorporating inference price alongside accuracy."));
B(p("That study prices inference, which is the easy half of the problem: inference prices are published by providers and require only arithmetic. It takes the labelled corpus as given. The present study inverts the emphasis. Inference price is looked up; the labelling cost that the classifier route actually incurs — the figure a bank cannot find in any price list — is measured directly, by timing the labelling of a random sample and pricing the result against published wage data."));
B(p("The active-learning literature has long treated annotation as a budgeted resource, and the notion of an annotation budget is not novel. What is unusual here is combining a measured annotation rate with a published inference price to express a single break-even quantity that an operations manager can act on."));

B(h2("Prior Work on the CFPB Complaint Corpus"));
B(p("The CFPB Consumer Complaint Database is a widely used public corpus. Most published work on it pursues downstream prediction rather than routing. A recent hybrid machine-learning framework [6] predicts monetary relief outcomes from complaint narratives, combining structured complaint metadata with narrative features."));
B(p("A considerable number of open implementations classify CFPB complaints by product, typically reporting accuracy figures in the region of 0.85 to 0.90. These are difficult to compare with one another, and difficult to compare with the present study, for a reason established in Section 3.4: the composition of the corpus changes substantially depending on which export window is used, and most such reports do not state their export range. On the three-year window used here, a model that reads nothing and always answers “credit reporting” achieves 0.719 accuracy; on a recent six-month window, the same trivial strategy achieves 0.318. An accuracy figure quoted without its window is therefore close to uninterpretable."));

B(h2("Label Quality in Benchmark Corpora"));
B(p("A developing line of research examines the reliability of the labels that benchmark corpora treat as ground truth, finding non-trivial error rates in widely used datasets and showing that model rankings can shift once labels are corrected."));
B(p("The CFPB corpus has an unusual property in this respect: its product label is selected by the consumer submitting the complaint, not assigned by a trained annotator. Consumers are not experts in the regulator's product taxonomy, and a consumer whose complaint concerns a collection agency reporting a disputed debt to a credit bureau may reasonably select either category. No published estimate of the resulting label error rate was found in the literature reviewed. Chapter 6 provides one."));

B(h2("Research Gap"));
B(p("Three gaps emerge from this review, and this study addresses each."));
B(bullet("No study located prices the classifier route on this corpus using measured annotation time, so the central operational trade-off between labelling cost and inference cost has not been quantified for complaint routing."));
B(bullet("Published classification results on this corpus generally omit the export window, which Section 3.4 shows is sufficient to change the difficulty of the task and the ranking of methods."));
B(bullet("The consumer-selected product label is treated as ground truth throughout the literature, with no published estimate of how frequently it is wrong."));

// ---------------- CHAPTER 3 ----------------
B(...chapter("Data"));

B(h2("Source"));
B(p("The data is the Consumer Financial Protection Bureau Consumer Complaint Database narratives archive [1], a public release of consumer complaints submitted to the United States federal regulator for consumer finance. Each record contains structured metadata — complaint identifier, date received, product and sub-product, company, state — and, where the consumer gave consent for publication, the free-text narrative of the complaint. Field definitions follow the published field reference [2]."));
B(p("The product field is the routing target. It is selected by the consumer at the point of submission from a fixed list, a fact that becomes material in Chapter 6."));

B(h2("Filtering and Preparation"));
B(p("Two filters are applied, both following the project brief."));
B(p("First, only complaints received after August 2023 are retained. The CFPB revised its product taxonomy at that point, consolidating and renaming several categories. Mixing records from before and after the revision would place the same complaint type under two different labels, making the target inconsistent. Second, only complaints carrying a published consumer narrative are retained, since the narrative is the model input and a complaint without one cannot be routed by any text-based method."));
B(p("The resulting window runs from September 2023 to August 2026 and comprises 17 export files containing 13,495,502 complaints in total, of which 2,323,440 carry a published narrative. De-duplication on complaint identifier removed no records. Narrative length has a median of 114 words, a 90th percentile of 357 words and a maximum of 6,617 words; the distribution is shown in Figure 3.1. The redaction masks that the CFPB inserts to remove personally identifying information are retained in the text exactly as published, since a deployed system would encounter them in the same form."));

B(figure(R + "narrative_lengths.png", 400, 1200, 600));
B(figCaption("Distribution of narrative length in words across the filtered corpus. The distribution is strongly right-skewed: the median narrative runs to 114 words while the longest exceeds 6,600."));

B(h2("Data Quality Problems Encountered"));
B(p("Two defects were found during preparation. Both are recorded here because each would have corrupted the results silently rather than raising an error, and because the second in particular is a failure mode that any replication of this work should guard against."));
B(h3("Inconsistent date formats across exports"));
B(p("Sixteen of the seventeen export files write dates in ISO form (YYYY-MM-DD), while the August 2026 export writes them day-first. Parsing the entire corpus under a single assumed format does not raise an exception; it silently converts the mismatched values to nulls, which would have dropped an entire month of complaints from the corpus without any indication that anything had gone wrong. Date format is therefore detected per file rather than assumed globally."));
B(h3("A duplicated extraction"));
B(p("An initial extraction process ran twice and produced a duplicate copy of every export file. Had the corpus been loaded in that state, the same complaint could have been drawn into both the training pool and the test set. Every score in this report would then have been inflated by an unknown amount, and the inflation would have been invisible in the results. The duplication was detected by a file-count check before any model was trained."));

B(h2("The Category Mix Depends on the Export Window"));
B(p("The most consequential property of this archive, and the finding with the widest implications beyond this study, is that the same source filtered by the same code presents a materially different classification problem depending on which exports are included."));
B(p("Over the six exports covering March to August 2026, credit reporting accounts for 4.10 per cent of complaints and debt collection is the largest category at 32.7 per cent, giving a majority-class accuracy of 0.318. Over the full seventeen-export window used in this study, credit reporting accounts for 71.7 per cent of complaints and the majority-class baseline rises to 0.719."));
B(p("This is not a descriptive footnote; it changes the task in three distinct ways. It changes what accuracy means, since on the long window a model that reads nothing and always answers “credit reporting” already scores 0.719, so that any reported accuracy must be read against that baseline rather than against zero. It changes which confusion dominates: on the long window the credit-reporting against debt-collection boundary is the largest single source of error for every method tested. And it renders published CFPB classification results largely incomparable unless they state their export range, as noted in Section 2.4."));
B(p("Table 3.1 gives the category distribution of the long window alongside the number of complaints of each category that fell into the random test draw."));

B(tableCaption("Category distribution over the September 2023 to August 2026 window, with test-set counts"));
B(table(
  ["Product category", "Complaints", "Share", "Test count"],
  [
    ["Credit reporting", "1,665,304", "71.68%", "1,437"],
    ["Debt collection", "222,885", "9.59%", "183"],
    ["Checking or savings account", "110,963", "4.78%", "101"],
    ["Credit card", "109,519", "4.71%", "92"],
    ["Money transfer / virtual currency", "87,880", "3.78%", "70"],
    ["Mortgage", "38,031", "1.64%", "31"],
    ["Vehicle loan or lease", "27,387", "1.18%", "25"],
    ["Student loan", "26,804", "1.15%", "25"],
    ["Payday / title / personal loan", "18,797", "0.81%", "18"],
    ["Prepaid card", "10,286", "0.44%", "11"],
    ["Debt or credit management", "5,584", "0.24%", "7"],
    ["Total", "2,323,440", "100%", "2,000"],
  ],
  [3200, 1800, 1600, 2066]
));

B(h2("The Corpus Is Closed"));
B(p("Narrative publication wound down before it ceased. The share of complaints carrying a published narrative held between 24 and 34 per cent through August 2025, fell below 4 per cent from January 2026 onward, and the August 2026 export contains a single published narrative among 667,140 complaints. The CFPB ended narrative publication on 14 August 2026."));
B(p("Two consequences follow. The corpus is closed, so these results cannot be refreshed against newer data. And the corpus is weighted towards 2023 to 2025, so the most recent period is thinly represented relative to its complaint volume."));

B(h2("Evaluation Splits"));
B(p("The test set comprises 2,000 complaints drawn uniformly at random with a fixed random seed. A development set of 200 complaints was drawn the same way. The remaining 2,321,240 complaints constitute the training pool. The three sets are disjoint."));
B(p([
  bold("The SHA-256 checksums of all three splits were committed to version control before any model was built or scored. "),
  run("This is the single most important methodological safeguard in the study: it means that no result reported here could have been obtained by drawing a more favourable test set after seeing an unfavourable one, and the claim is verifiable by any reader with access to the repository rather than resting on assurance."),
]));
B(p("An earlier version of the test set had been drawn stratified on product, which fixes each category's test count and reduces variance in the per-category scores. The brief specifies a random draw, and the deviation had not been agreed in advance, so the stratified set was archived and the test set redrawn at random."));
B(p("The cost of that correction is visible in the final column of Table 3.1. Only six of the eleven categories have at least 30 test complaints, and the smallest has seven. In a category of seven, a single complaint changing status moves that category's F1 by roughly 14 percentage points and the overall macro F1 by roughly 1.3 points. Per-category results in Chapter 5 are therefore always presented alongside their test counts, and a secondary macro F1 restricted to adequately measured categories is reported throughout."));
B(p("Two groups of complaints were deliberately excluded from the test and development draws and assigned to the training pool: the 200 complaints used during prompt development in an earlier phase of the project, and eleven complaints read while characterising the corpus. Scoring any of these would have allowed information obtained during development to leak into the final test result."));

B(h2("Ethical Considerations"));
B(p("The data is public and published by the regulator with the consent of the complainants concerned. Personally identifying information is redacted at source by the CFPB before publication, and no attempt was made at any stage to reverse those redactions or to re-identify any complainant. No complaint text is reproduced in this report. The analysis is conducted at the level of category distributions and aggregate model performance, and no individual complaint or company is singled out."));

// ---------------- CHAPTER 4 ----------------
B(...chapter("Methodology"));

B(h2("Research Design"));
B(p("The study is a controlled comparative evaluation. Both methods are scored on the same 2,000 complaints, using the same measures, computed by the same code. The only quantity varied deliberately is the number of labelled examples available to the classifier, which is the independent variable that produces the learning curve on which the break-even analysis depends."));
B(p("The design is quantitative throughout, with one qualitative component: the adjudication of model-label disagreements reported in Chapter 6, which required human judgement against a written rubric."));

B(h2("Evaluation Measures"));
B(p("Four measures are reported for each method: accuracy, macro F1, cost per 1,000 complaints routed, and time per 1,000 complaints. Each method additionally produces a confusion matrix over the eleven categories."));
B(h3("Why macro F1 is the primary measure"));
B(p("Macro F1 is the unweighted arithmetic mean of the eleven per-category F1 scores, where each category's F1 is the harmonic mean of its precision and recall."));
B(p("Accuracy alone is inadequate for this corpus and the reason is arithmetic rather than stylistic. With one category constituting 71.7 per cent of the test set, accuracy is dominated by performance on that category: a model achieving perfect accuracy on credit reporting and zero on everything else would still score 0.717, which is a figure that sounds respectable and describes a system useless for routing. Macro F1 assigns a category of seven complaints the same weight as a category of 1,437, which aligns the measure with the operational requirement that mortgage complaints reach the mortgage team even though mortgage complaints are rare."));
B(p("Macro F1 carries its own distortion in the opposite direction: because five categories have fewer than 30 test complaints, their F1 scores are measured imprecisely, and macro F1 inherits that imprecision at full weight. A secondary macro F1 over the six categories with at least 30 test complaints is therefore reported alongside. Section 5.5 shows that the two disagree sufficiently to reverse the ranking of methods, which is itself a finding."));

B(h2("Method A: TF-IDF with Logistic Regression"));
B(p("Each narrative is converted into a TF-IDF feature vector over word unigrams and bigrams, with a minimum document frequency of two, sublinear term-frequency scaling and a maximum of 200,000 features. A multinomial logistic regression with balanced class weights is then fitted. Balanced class weights scale each class's contribution to the loss inversely to its frequency, which prevents the optimiser from reaching a low training loss by predicting the majority category almost everywhere."));
B(p("Eight training sizes were evaluated: 100, 500, 2,000, 10,000, 20,000, 30,000, 50,000 and 100,000 labelled complaints, each drawn at random from the training pool. At the three smallest sizes the draw is repeated three times with different seeds and results are averaged, so that the sampling variation that dominates small training sets is exposed rather than concealed behind a single lucky or unlucky draw. Larger sizes use a single draw, a limitation acknowledged in Section 7.5."));
B(p([
  bold("The confusion matrix and per-category scores for Method A are taken from the largest training size, 100,000, and this choice was fixed before results were examined. "),
  run("Selecting instead whichever run produced the most favourable test score would have constituted a look at the test set, small but real, and would have invalidated the sealed-set discipline described in Section 3.6."),
]));
B(p("Training cost is the one-off labelling cost derived in Section 4.5. Running cost is effectively zero and prediction time is under a tenth of a second per 1,000 complaints, several orders of magnitude faster than either language model."));

B(h2("Method B: Zero-Shot Large Language Models"));
B(p("Two models from a single provider were evaluated, the brief requiring one inexpensive and one more capable: gemini-3.5-flash-lite at its minimal reasoning setting, and gemini-3.8-flash at its lowest available reasoning setting. Both were run at temperature zero to make outputs as close to deterministic as the provider permits."));
B(p("The lowest available reasoning level was selected for both because reasoning tokens are billed at the output rate, and the task is a single-label assignment rather than a multi-step inference problem. Permitting extended reasoning would have raised cost substantially for a task whose answer is one category name."));
B(h3("Prompt and output validation"));
B(p("The prompt presents the eleven categories, each with a one-line description, and requests the category name alone with no explanation. Every response is checked for an exact match against the category list after stripping surrounding whitespace. Any response that does not match exactly is recorded as invalid and scored as incorrect; invalid responses are never silently repaired or re-mapped to the nearest category, since doing so would credit the model with an answer it did not give. In the final test runs, Flash-Lite produced one invalid response out of 2,000 and Flash produced none. The full text of the frozen prompt appears in Appendix B."));
B(h3("Pre-registered prompt discipline"));
B(p("Prompt development used the 200-complaint development set exclusively. The test set was never consulted during prompt design."));
B(p([
  run("A rule for accepting a prompt revision was written down "),
  ital("before"),
  run(" any revision was evaluated: a new version would be adopted only if it improved development macro F1 by at least 0.02 on both models with no accuracy reduction on either. Version v2 satisfied this rule, improving development macro F1 by 0.045 on Flash-Lite and 0.043 on Flash, with accuracy gains of roughly 7.5 percentage points on each."),
]));
B(p("A third version was then tested under the same rule. It raised Flash-Lite's development macro F1 by 0.021 but reduced Flash's by 0.065 and its accuracy by 0.030. It therefore failed the rule and was rejected, and v2 was retained. The accepted prompt was hashed, frozen, and executed once against the test set. No further version was attempted after that point."));
B(p("This discipline matters because prompt engineering against a test set is a well-recognised route to overstated zero-shot results. Registering the acceptance criterion in advance, freezing the prompt by hash, and permitting a single scored test run bounds the extent to which the prompt could have been fitted to anything beyond the 200 development complaints."));

B(h2("Measuring the Cost of Labelling"));
B(p("The labelling cost is the quantity that makes this comparison meaningful, and it was measured rather than assumed."));
B(p("Fifty complaints were drawn at random from the training pool and labelled by the author on a purpose-built timed page. The page recorded only active time, pausing when the window lost focus, and concealed the consumer's label so that the task was genuine classification rather than confirmation. The mean was 46.0 seconds per complaint and the median 25.9 seconds, over 38.3 minutes of total active time, at a median reading rate of 192 words per minute, which is consistent with careful reading of unfamiliar text."));
B(p("The mean rather than the median is used for the headline figures. Labelling cost is a total accumulated over every complaint in a training set, and the long narratives that pull the mean above the median are part of what a bank would actually pay for. The median is nevertheless carried through the analysis as a sensitivity bound in Section 5.7."));
B(p([
  bold("An earlier labelling trial was discarded. "),
  run("In that first attempt, 22 of 50 responses were submitted faster than 500 words per minute, which exceeds the rate at which the text can physically be read. The trial therefore measured something other than reading and deciding, and it was deleted rather than averaged into the result. The second sample excluded the complaints used in the first, so that no complaint was labelled twice."),
]));
B(p("Wages are taken from the United States Bureau of Labor Statistics Occupational Employment and Wage Statistics for May 2025, depository credit intermediation [9]: 24.01 dollars per hour for Customer Service Representatives, used as the main case, and 46.79 dollars per hour for Compliance Officers, used as a high case reflecting a bank that requires regulated staff to perform the labelling."));
B(p("These are wages only. A bank's fully loaded cost including benefits, supervision, workspace and overhead is materially higher. No markup is applied, because any multiplier would require its own source and introducing an unsourced one would undermine the point of measuring rather than assuming. The figures reported are therefore conservative, and the direction of that conservatism favours the language models."));
B(p("Labelling cost is consequently 307 US dollars per 1,000 labels in the main case and 598 dollars in the high case, with 173 dollars per 1,000 at the median time and main wage."));

B(h2("Defining the Break-Even Point"));
B(p("The break-even training size for a given language model on a given measure is defined as the first measured training size at which Method A reaches that model's score and remains at or above it at every larger size tested. The trailing condition prevents a single favourable draw at an intermediate size from being reported as a crossing."));
B(p("Results are reported as a measured bracket, which is the primary answer, accompanied by a log-linear interpolation between the bracketing sizes that is always labelled as interpolated. Two qualifications are applied. Where the language model's score lies closer to the lower size's mean than half the spread of that size's three draws, the crossing falls inside the sampling noise and no interpolated figure is quoted. Where any individual draw at the upper size falls below the language model, the crossing is reported as occurring “around” that size rather than “by” it."));
B(p("Each break-even is then converted into monetary terms as the labelling cost of N labels divided by the language model's cost per 1,000 complaints, which expresses the labelling investment as the number of complaints the same expenditure would route through that model."));

B(h2("Statistical Testing"));
B(p("To determine whether observed differences exceed sampling noise, a paired bootstrap was performed. The 2,000 test complaints were resampled with replacement 10,000 times under a fixed seed. On each iteration the identical resample is applied to all three methods, so that differences between methods are paired and the variance arising from which complaints happen to constitute the test set is shared rather than counted twice against each method independently."));
B(p("Where a resample contained no instance of a given category, that category's F1 is undefined and the category is dropped from that resample's macro average for all three methods simultaneously. This occurred in 9 of 10,000 resamples, always involving the seven-complaint category."));
B(p("Two limits on the resulting intervals must be stated plainly. They capture only the variance arising from test-set composition. They do not capture variance from which 100,000 training complaints Method A happened to draw, since only one draw was taken at that size, nor variance across repeated language-model runs, since each model was run once."));

B(h2("Reproducibility"));
B(p("Every random operation in the study uses a fixed, recorded seed: the split draws, the training-set draws at each size, the bootstrap resampling and the audit sample. All code, intermediate outputs, raw per-complaint predictions, timing logs and adjudication records are retained in a version-controlled repository with commits timestamped as the work proceeded, so that the order in which decisions were taken is externally verifiable rather than reconstructed after the fact. Appendix D gives reproduction instructions."));

// ---------------- CHAPTER 5 ----------------
B(...chapter("Results"));

B(h2("Overall Comparison"));
B(p("Table 5.1 presents the headline comparison across all methods and training sizes. Method A figures at 100, 500 and 2,000 labels are means over three independent draws. Cost for Method A is the one-off labelling cost at the main wage; its running cost is negligible. Cost for the language models is incurred on every complaint routed, without end."));

B(tableCaption("Accuracy, macro F1, cost and speed for all methods on the same 2,000-complaint test set"));
B(table(
  ["Method", "Labels", "Accuracy", "Macro F1", "Cost per 1,000", "Sec. per 1,000"],
  [
    ["Majority-class baseline", "0", "0.7185", "—", "—", "—"],
    ["Method A", "100", "0.7543", "0.2099", "$31 once", "0.06"],
    ["Method A", "500", "0.8180", "0.3719", "$153 once", "0.07"],
    ["Method A", "2,000", "0.8370", "0.5011", "$614 once", "0.08"],
    ["Method A", "10,000", "0.8650", "0.6577", "$3,070 once", "0.08"],
    ["Method A", "20,000", "0.8635", "0.6610", "$6,140 once", "0.09"],
    ["Method A", "30,000", "0.8665", "0.6899", "$9,200 once", "0.10"],
    ["Method A", "50,000", "0.8690", "0.6913", "$15,300 once", "0.10"],
    ["Method A", "100,000", "0.8685", "0.6976", "$30,700 once", "0.09"],
    ["Gemini Flash-Lite", "0", "0.7600", "0.6682", "$0.228 each time", "857"],
    ["Gemini Flash", "0", "0.8315", "0.7417", "$0.910 each time", "2,858"],
  ],
  [2400, 1100, 1250, 1200, 1550, 1166]
));

B(h3("The learning curve flattens"));
B(p("Method A's macro F1 rises steeply from 0.2099 at 100 labels to 0.6577 at 10,000, then gains only 0.040 over the subsequent 90,000 labels, and just 0.0063 between 50,000 and 100,000. Accuracy saturates earlier still, reaching approximately 0.865 by 10,000 labels and remaining flat thereafter."));
B(p("This flattening is the economically significant feature of the curve. It means that beyond roughly 10,000 labels a bank is purchasing very little additional performance for substantial additional labelling expenditure. Because sizes from 10,000 upward rest on a single draw, small differences between adjacent large sizes — such as the apparent dip at 20,000 — lie within draw-to-draw noise and should not be interpreted."));

B(h3("Why the stronger language model costs four times the cheaper one"));
B(p("The two language models agree with each other on 88.1 per cent of test complaints. Mean input is 715 tokens per complaint for both. Flash nevertheless costs almost four times what Flash-Lite costs, for two compounding reasons: its published prices are 2.5 times higher for input and 1.5 times higher for output, and it additionally consumes approximately 94 reasoning tokens per complaint, which are billed at the output rate. It is also 3.3 times slower per call."));

B(h2("The Learning Curve and the Decision Chart"));
B(p("Figure 5.1 presents Method A's macro F1 against labelled examples on a logarithmic scale, with the two language models drawn as horizontal reference lines and the top axis giving the one-off labelling cost of each training size. Figure 5.2 is the companion chart on accuracy."));

B(figure(R + "decision_chart.png", 420, 2098, 1196));
B(figCaption("Decision chart. Method A's test macro F1 against the number of labelled examples, with minimum-maximum bars showing the spread of the three draws at the smallest sizes. The shaded band marks the measured bracket against Flash-Lite and the hollow marker the interpolated estimate within it. The gap to Flash at 100,000 labels is drawn as a dashed line and annotated with its 95 per cent bootstrap interval, because that gap is suggestive rather than statistically established."));

B(figure(R + "accuracy_chart.png", 420, 2098, 1196));
B(figCaption("Companion chart on accuracy, same layout. The dotted horizontal line is the majority-class baseline of 0.7185. Against that baseline, Flash-Lite's 0.7600 represents roughly four points of improvement over reading nothing at all, Flash at 0.8315 performs substantive work, and Method A separates from both from approximately 2,000 labels onward."));

B(h2("Two Break-Even Points That Disagree"));
B(p("The central result of this study is that the answer to RQ3 depends on which measure the bank cares about, and that the two answers do not merely differ in magnitude. They point in opposite directions."));

B(tableCaption("Break-even points: labelled examples Method A requires to match each language model"));
B(table(
  ["Measure and model", "Measured bracket", "Reported as", "Labelling cost", "Equivalent volume"],
  [
    ["Accuracy vs Flash-Lite", "100–500", "just above 100", "$153", "673,000 complaints"],
    ["Accuracy vs Flash", "500–2,000", "around 2,000", "$614", "674,000 complaints"],
    ["Macro F1 vs Flash-Lite", "20,000–30,000", "20,000–30,000", "$9,200", "40.4 million complaints"],
    ["Macro F1 vs Flash", "no crossing to 100,000", "not matched", "—", "—"],
  ],
  [2300, 1700, 1500, 1400, 1766]
));

B(h3("On accuracy, the classifier overtakes both models early"));
B(p("Method A passes Flash-Lite just above 100 labels. All three draws at 100 labels fall below Flash-Lite's 0.7600 and all three at 500 lie above it, but the model's score sits only 0.0057 above the mean at 100 labels, which is less than half the spread of those three draws. No point within the bracket can therefore be pinned down, and no interpolated figure is quoted."));
B(p([
  run("Method A passes Flash around 2,000 labels. "),
  bold("The qualifier is important and should not be dropped when the result is quoted. "),
  run("The mean at 2,000 labels is 0.8370 against Flash's 0.8315, but the three individual draws were 0.8335, 0.8295 and 0.8480, and the second of these fell below Flash. A bank labelling 2,000 complaints can expect to match Flash on accuracy; it cannot be certain of doing so. The classifier's decisive and statistically established accuracy advantage, reported in Section 5.5, is measured at 100,000 labels."),
]));

B(h3("On macro F1, the classifier never matches the stronger model"));
B(p("Method A's macro F1 point estimate remains below Flash at every training size measured. It does overtake Flash-Lite, between 20,000 and 30,000 labels, at a labelling cost of approximately 9,200 US dollars, which is the same expenditure that would route roughly 40 million complaints through Flash-Lite."));
B(p("Against Flash the curve has simply flattened. Doubling the training set from 50,000 to 100,000 labels adds 0.0063 macro F1 and leaves the point estimate 0.044 below Flash. More labels of the same kind are not closing the measured gap, and extrapolating the curve suggests they would not close it at any realistic budget."));
B(p("The near-identical equivalent volumes in the two accuracy rows of Table 5.2, 673,000 and 674,000 complaints, are an arithmetic coincidence rather than a finding. Flash costs 3.99 times Flash-Lite per complaint and its bracket terminates at four times the number of labels, so the two factors very nearly cancel."));

B(h3("What the accuracy break-evens do not tell a bank"));
B(p("The accuracy break-evens say very little about rare categories, and this is easy to overlook. Because the training draws are random, a draw of 500 labels contains on average approximately one complaint from the rarest category, and a draw of 2,000 contains approximately five. A classifier trained on five examples of a category cannot be expected to route that category reliably, whatever its overall accuracy. Only at the macro F1 break-even against Flash-Lite, at 20,000 to 30,000 labels, does the rarest category accumulate roughly 48 to 72 training examples."));

B(h2("Per-Category Performance"));
B(p("Table 5.3 decomposes the comparison by category, with test counts alongside each score so that the reliability of each row is visible."));

B(tableCaption("Per-category F1 scores with test counts, and the two macro averages"));
B(table(
  ["Category", "Test n", "Method A", "Flash-Lite", "Flash"],
  [
    ["Credit reporting", "1,437", "0.9298", "0.8471", "0.8956"],
    ["Debt collection", "183", "0.7356", "0.4478", "0.5277"],
    ["Checking or savings account", "101", "0.8041", "0.7677", "0.8384"],
    ["Credit card", "92", "0.6582", "0.6054", "0.7345"],
    ["Money transfer", "70", "0.8322", "0.7971", "0.8111"],
    ["Mortgage", "31", "0.8235", "0.8358", "0.8814"],
    ["Student loan", "25", "0.7925", "0.8214", "0.8519"],
    ["Vehicle loan or lease", "25", "0.5882", "0.5283", "0.7119"],
    ["Payday / personal loan", "18", "0.5500", "0.6667", "0.7222"],
    ["Prepaid card", "11", "0.7368", "0.7000", "0.7368"],
    ["Debt or credit management", "7", "0.2222", "0.3333", "0.4444"],
    ["Macro F1, all 11 categories", "", "0.6976", "0.6682", "0.7417"],
    ["Macro F1, 6 categories n≥30", "", "0.7972", "0.7168", "0.7818"],
  ],
  [2800, 1200, 1500, 1500, 1666]
));

B(p([
  run("Table 5.3 locates Flash's macro F1 advantage precisely, and the location undermines a simple reading of it. The advantage arises entirely from the five smallest categories, where Flash exceeds Method A in every case but a tie on prepaid card. Among the six categories with at least 30 test complaints, "),
  bold("the ranking reverses: Method A scores 0.7972 against Flash's 0.7818."),
  run(" The language model's apparent superiority on macro F1 is therefore concentrated in categories measured on between 7 and 25 complaints — 86 complaints in total out of 2,000 — which is precisely where measurement is least reliable."),
]));
B(p("The clearest well-measured gap runs in the opposite direction. On debt collection, with 183 test complaints, Method A scores 0.7356 against 0.5277 for Flash and 0.4478 for Flash-Lite, a margin far too large to attribute to measurement noise at that sample size."));

B(h2("Statistical Significance"));
B(p("Table 5.4 reports the paired bootstrap described in Section 4.7. Method A throughout refers to the 100,000-label model."));

B(tableCaption("Paired bootstrap over 10,000 resamples of the test set"));
B(table(
  ["Paired difference", "Point estimate", "95% interval", "Share ahead"],
  [
    ["Flash − A, macro F1, all 11", "+0.0440", "−0.0014 to +0.0936", "97.1%"],
    ["Flash − A, macro F1, 6 large", "−0.0154", "−0.0416 to +0.0117", "12.9%"],
    ["Flash − A, accuracy", "−0.0370", "−0.0540 to −0.0205", "0.0%"],
    ["A − Flash-Lite, macro F1, all 11", "+0.0295", "−0.0169 to +0.0754", "89.2%"],
    ["A − Flash-Lite, macro F1, 6 large", "+0.0805", "+0.0542 to +0.1086", "100.0%"],
    ["A − Flash-Lite, accuracy", "+0.1085", "+0.0905 to +0.1270", "100.0%"],
  ],
  [3100, 1500, 2100, 1966]
));

B(p("This table is where the two halves of the headline result separate decisively."));
B(bullet([bold("The accuracy result is established. "), run("Method A is ahead of Flash in every one of 10,000 resamples, and ahead of Flash-Lite in every one. Neither ranking reverses even once. The confidence intervals exclude zero comfortably.")]));
B(bullet([bold("The macro F1 result is not. "), run("Flash leads in 97.1 per cent of resamples, but the 95 per cent interval includes zero, missing it by 0.0014. The sign of the difference reverses in 2.9 per cent of resamples. Both the claim that Flash wins on macro F1 and the claim that there is no difference overstate what this evidence supports; the defensible description is that the gap is suggestive but not statistically established.")]));
B(bullet([bold("On well-measured categories there is no separation at all. "), run("Across the six categories with at least 30 test complaints, Method A's 0.0154 lead over Flash also includes zero within its interval. Against Flash-Lite, by contrast, Method A is clearly and consistently ahead on every measure.")]));

B(h2("Confusion Analysis"));
B(p("Figure 5.3 presents the confusion matrices for all three methods."));
B(figure(R + "confusion_matrices.png", 430, 3584, 1290));
B(figCaption("Confusion matrices for the three methods on the same 2,000 test complaints. Cells give counts, with shading proportional to the share of each row. The credit-reporting against debt-collection boundary dominates the error profile of every method and is the single largest source of error for both language models."));

B(p("A single confusion dominates every method. Both language models assign large numbers of credit-reporting complaints that happen to mention a debt or a collection account to debt collection instead: 250 such cases for Flash-Lite and 161 for Flash, against 75 for Method A. Each of these is a false positive that depresses the precision of the debt-collection category, which explains the per-category gap identified in Section 5.4."));
B(p("The mechanism is instructive. The classifier, trained on how consumers in this corpus actually assign these complaints, has learned the boundary as consumers draw it in practice. The language models, having only the category names and one-line descriptions, apply their own reading of what “debt collection” means, and that reading places the boundary elsewhere. Which of the two placements is correct is not a question the accuracy figures can answer, because both are scored against the consumer's choice. Chapter 6 addresses it directly."));

B(h2("Sensitivity of the Cost Figures"));
B(p("Every cost figure in this study rests on a mean of 46.0 seconds measured over 50 complaints, which is a small sample and should be treated as such."));
B(p("The band running from the median time at the main wage to the mean time at the high wage, 173 to 598 US dollars per 1,000 labels, is a more honest guide to the plausible range than any single point estimate. The qualitative conclusion is unaffected at every point within that band: labelling a few thousand complaints costs hundreds of dollars, labelling the 20,000 to 30,000 required to match Flash-Lite on macro F1 costs thousands, and both quantities are large relative to routing costs of 0.228 to 0.910 dollars per 1,000 complaints."));
B(p("One forward-looking factor should be recorded. The published prices used throughout are those in force on the date the test runs were executed. The stronger model's input and output prices are scheduled to double on 1 January 2027, which would approximately double its cost per 1,000 complaints and halve every equivalent-volume figure in Table 5.2. The direction of the recommendation in Section 7.2 would be reinforced rather than reversed."));

B(h2("The Result Depends on the Data Window"));
B(p("Because Section 3.4 established that the category mix shifts with the export range, the entire comparison was also completed on the six-month window, with its own separately sealed test set and the same frozen prompt. Methods are compared only within a window and never across windows, since the two windows constitute different problems."));

B(tableCaption("The same comparison on a six-month window and on the three-year window"));
B(table(
  ["Quantity", "Six-month window", "Three-year window"],
  [
    ["Majority-class accuracy", "0.318", "0.719"],
    ["Method A at 10,000 (accuracy / macro F1)", "0.809 / 0.741", "0.865 / 0.658"],
    ["Method A at 50,000 (accuracy / macro F1)", "0.837 / 0.781", "0.869 / 0.691"],
    ["Flash-Lite (accuracy / macro F1)", "0.828 / 0.753", "0.760 / 0.668"],
    ["Flash (accuracy / macro F1)", "0.843 / 0.766", "0.832 / 0.742"],
  ],
  [3800, 2400, 2466]
));

B(p("The contrast in Table 5.5 is stark. On six months of data, Method A's macro F1 was still rising at 50,000 labels and had already overtaken both language models. On three years it flattens with its point estimate below Flash. The same method, the same code and the same prompt yield a different break-even on a different window of the same archive."));
B(p("The leading candidate explanation is the category mix. When categories are weighted equally, the mix determines which categories are thin in the training draw, and the long window renders five of eleven categories very thin indeed. This finding is a caution to the wider literature: a break-even result on this corpus is a property of the window as much as of the methods."));

// ---------------- CHAPTER 6 ----------------
B(...chapter("Error Analysis: Auditing the Reference Labels"));

B(h2("Rationale"));
B(p("Every score reported in Chapter 5 treats the consumer's chosen product category as correct. Consumers select that category themselves at the point of submission, and they are not experts in the regulator's taxonomy. When a model disagrees with the consumer, it is not safe to assume the model is the party in error."));
B(p("This matters for the central comparison because the single largest confusion for every method, identified in Section 5.6, lies exactly on the boundary where consumer misclassification is most plausible: a complaint about a collection agency reporting a disputed debt to a credit bureau can reasonably be filed under either category. This chapter estimates how often the reference label itself is wrong."));

B(h2("Design"));
B(p("The design was fixed and committed to version control before any test complaint was read."));
B(p("A sample of 90 Flash disagreements, 90 Flash-Lite disagreements and 60 Method A disagreements was drawn at random within each method. Where two methods produced the same incorrect label for the same complaint, the pair was presented once rather than twice, so 240 draws reduced to 203 distinct items. All 203 were placed in a single randomly ordered queue."));
B(p("Each item displayed the complaint narrative, the consumer's label and a model's label, and never revealed which model had produced it. The rubric defined three verdicts, each illustrated by a worked example drawn from the development set: the model was wrong; the consumer's label was wrong; or the complaint genuinely concerns two products so that no single label is correct. A fourth flag recorded items fitting none of these, governed by a pre-registered rule that if more than 5 per cent of items were flagged, the rubric was inadequate and should be revised and the items re-reviewed."));

B(h2("What Actually Happened, and Why It Is Disclosed"));
B(p([
  bold("The review that was carried out was not the review that was planned, and the difference is disclosed here in full rather than omitted. "),
  run("Items 1 to 20 were adjudicated by hand. Items 21 to 203 — that is, 183 of the 203 — were adjudicated with assistance from Gemini."),
]));
B(p("The discrepancy was evident from the timing logs before any unblinding occurred: those items were answered at a rate of roughly one every ten seconds irrespective of complaint length, whereas the hand-reviewed items took between 14 and 201 seconds each and scaled with narrative length."));
B(p([
  bold("This constitutes a conflict of interest, because Gemini is Method B in this study. "),
  run("Employing it to judge whether the model or the consumer was in error risks a systematic lean towards readings that favour its own model family. The method key was never opened during adjudication, so the review remained blind as to which method produced each label; the risk is therefore a general lean rather than knowledge of the source."),
]));
B(p("Three options were available: discard the adjudication entirely and repeat 203 items by hand, report the result without qualification, or measure the size of the effect and report it. The third was chosen, on the grounds that discarding the work would have left the chapter unevidenced within the available time, and reporting without qualification would have been dishonest."));

B(h2("The Audit"));
B(p("To measure the effect, 45 of the 183 model-assisted items were drawn at random, without opening the method key, and re-adjudicated by hand on a blind page that did not display the earlier verdicts."));
B(p("Agreement was 37 of 45, or 82.2 per cent, with a Cohen's kappa of 0.74, which falls in the range conventionally described as substantial agreement [12]."));
B(p([
  bold("The specific concern that motivated the audit was not supported. "),
  run("The self-favouring hypothesis predicts that model-assisted verdicts would select “the model was wrong” less frequently than a human reviewer. They selected it "),
  ital("more"),
  run(" frequently: 19 times against 15 on the same items, and 16 against 13 on the subset whose labels originated from a language model. The lean, if any, runs opposite to the direction feared."),
]));
B(p("This does not exonerate the procedure. Forty-five items cannot exclude other forms of bias, and a different pattern did emerge: five of the eight disagreements were items the human reviewer judged genuinely ambiguous while the model-assisted review assigned them firmly to one side. The assisted verdicts appear less willing to call a complaint ambiguous, which would tend to understate the “genuinely two products” category rather than inflate any particular method's standing."));

B(h2("Results of the Adjudication"));
B(tableCaption("Verdicts on 203 sampled model-label disagreements"));
B(table(
  ["Verdict", "Items", "Share", "95% confidence interval"],
  [
    ["The model was wrong", "72", "35.5%", "29.2% – 42.3%"],
    ["The consumer's label was wrong", "65", "32.0%", "26.0% – 38.7%"],
    ["Genuinely two products", "49", "24.1%", "18.8% – 30.5%"],
    ["Insufficient information to judge", "17", "8.4%", "5.3% – 13.0%"],
    ["Total", "203", "100%", ""],
  ],
  [3100, 1200, 1400, 2966]
));

B(p([
  run("The headline finding lies in the second and third rows. "),
  bold("In only about a third of the cases where a model disagreed with the consumer was the model clearly wrong."),
  run(" In another third the consumer had selected the wrong category, and in a further quarter the complaint genuinely concerned two products, so that no single label could be correct."),
]));

B(h3("A second disclosed deviation"));
B(p("The fourth row records a departure from the pre-registered design. At 8.4 per cent, the flagged share exceeds the 5 per cent trigger that required the rubric to be revised and the items re-reviewed. Instead, the flag is reported here as a fourth substantive category."));
B(p("The justification, and the reader may weigh it, is that the reviewers' notes on these items describe very short or heavily redacted complaints naming neither candidate product. A revised three-group rubric could not have resolved them, because the information required is not present in the text. The departure is nevertheless recorded as a departure rather than presented as the original design."));

B(h3("The two language models fail differently"));
B(p("Splitting the verdicts by the method that produced the disputed label reveals a difference not visible in the aggregate scores. Flash-Lite is the party at fault in 43.3 per cent of its disagreements, whereas Flash at 26.7 per cent is close to Method A's 23.3 per cent. For both Flash and Method A, the consumer's label is the erroneous one in exactly 40 per cent of disagreements."));
B(p("The cheaper model therefore does not merely make more errors than the more expensive one; a larger proportion of its errors are genuine model errors rather than disagreements with a label that was itself wrong. The quality gap between the two language models is wider than the headline accuracy difference of 7.2 percentage points suggests."));

B(h2("Adjusted Accuracy"));
B(p("If a substantial share of disagreements are consumer errors rather than model errors, then measured accuracy understates true routing accuracy. Applying each method's sampled verdict shares to the full population of its test disagreements yields the ranges in Table 6.2. The lower bound counts only “the consumer's label was wrong” as actually correct; the upper bound additionally counts “genuinely two products”, on the reasoning that a routing decision cannot be faulted for selecting one of two defensible destinations."));

B(tableCaption("Measured against adjusted accuracy"));
B(table(
  ["Method", "Measured accuracy", "Disagreements", "Adjusted range"],
  [
    ["Method A (100,000 labels)", "0.8685", "263", "0.921 – 0.958"],
    ["Gemini Flash", "0.8315", "337", "0.899 – 0.942"],
    ["Gemini Flash-Lite", "0.7600", "479", "0.827 – 0.877"],
  ],
  [2900, 1800, 1700, 2266]
));

B(p("Every method performs better than its measured accuracy indicates, by roughly 5 to 12 percentage points, and the ranking is unchanged. The accuracy break-evens of Section 5.3 therefore stand."));
B(p("The estimate is nonetheless rough, and three limitations should be stated. It adjusts only disagreements. It assumes that a consumer label with which the model agreed is correct, which is not guaranteed. And each share rests on between 60 and 90 sampled items. As a robustness check, replacing the 45 audited verdicts with their hand-reviewed counterparts moves any share by at most 3.4 percentage points and changes no conclusion."));

B(h2("Implications for the Benchmark"));
B(p("The wider implication extends beyond this study. The CFPB consumer-selected product label is a noisy reference, and the noise is concentrated on the credit-reporting against debt-collection boundary, which is the largest confusion for every method tested."));
B(p("Comparisons between methods are less affected than absolute scores, because all methods are scored against the same noisy labels and the noise therefore applies roughly equally. Absolute accuracy figures, however, systematically understate performance. Any study reporting a single accuracy number against consumer-selected CFPB labels, without qualification, is measuring something noisier than it appears to be."));

// ---------------- CHAPTER 7 ----------------
B(...chapter("Discussion"));

B(h2("Answering the Research Questions"));
B(h3("RQ1: How accurate is each approach?"));
B(p("At 100,000 labels Method A achieves 0.8685 accuracy and 0.6976 macro F1. Gemini Flash achieves 0.8315 and 0.7417, Gemini Flash-Lite 0.7600 and 0.6682. The ordering depends on the measure: Method A leads clearly on accuracy, Flash leads on macro F1 across all eleven categories, and Method A leads again on macro F1 restricted to the six adequately measured categories. Only the accuracy ordering survives statistical testing."));
B(h3("RQ2: What does each cost?"));
B(p("Method A costs between 31 and 30,700 US dollars once, depending on training size, with negligible running cost thereafter. Flash-Lite costs 0.228 dollars and Flash 0.910 dollars per 1,000 complaints, charged on every complaint indefinitely. The structural difference is more important than the magnitudes: one is a capital expenditure, the other an operating expenditure that scales linearly with complaint volume and never terminates."));
B(h3("RQ3: How many labels does the classifier need?"));
B(p("On accuracy, just above 100 labels to match Flash-Lite and around 2,000 to match Flash, the latter costing approximately 614 dollars, equivalent to routing 674,000 complaints through Flash. On macro F1, between 20,000 and 30,000 labels to match Flash-Lite, and no quantity up to 100,000 labels suffices to match Flash."));

B(h2("The Decision Rule"));
B(p("Translating these results into an operational recommendation requires precision about which claim the evidence actually supports."));
B(p([
  bold("Recommendation. "),
  run("Label approximately 2,000 past complaints and train the classifier. At that size its mean accuracy over three draws, 0.8370, matches the stronger language model's 0.8315, and once trained it costs essentially nothing to operate, against a per-complaint charge that never ends. Labelling 2,000 complaints costs roughly 614 US dollars at the main wage, which is the same expenditure that would route approximately 674,000 complaints through that model."),
]));
B(p([bold("Two qualifications must travel with that recommendation and should not be separated from it.")]));
B(p([
  bold("First, at 2,000 labels the match is expected rather than assured. "),
  run("One of the three draws at that size fell marginally below Flash. The classifier's decisive accuracy advantage — the one that held in all 10,000 bootstrap resamples — is measured at 100,000 labels, where it scores 0.8685 against 0.8315. A bank labelling 2,000 complaints should expect parity on accuracy, not the substantial margin that the 100,000-label figure describes. Labelling beyond 2,000 widens the margin; it does not change the direction of the answer."),
]));
B(p([
  bold("Second, on rare categories the evidence does not separate the two methods at all. "),
  run("If rare-category routing accuracy is operationally critical — as it may be where a thinly represented product carries disproportionate regulatory or financial exposure — both methods should be run on a sample of the bank's own complaints before committing to either."),
]));
B(p("For a product category with more than roughly 2,000 labelled examples available, the classifier is the economical choice. For a newly launched category with no labelled history whatsoever, the language model is the only option that functions immediately, and it should be used until sufficient examples accumulate to train a classifier. This is a genuine and underrated strength of the zero-shot approach that no break-even figure captures: it has no cold-start problem at all."));

B(h2("Implications for Practice"));
B(p("Three practical implications follow for a bank evaluating this decision."));
B(p("The choice should be made per category rather than per institution. A bank operating eleven product lines need not adopt a single method across all of them. Categories with deep labelled history are well served by the classifier; newly launched products are well served by the language model until history accumulates. A hybrid deployment of this kind was not tested in this study and is offered as reasoning rather than as a finding."));
B(p("The labelling investment is modest relative to its return. Six hundred dollars is not a material sum for a bank, and it purchases a system with no marginal cost. The barrier to the classifier route is organisational rather than financial: it requires someone to own a labelling exercise, which is harder to authorise than an API subscription even when it is far cheaper."));
B(p("Finally, the cost comparison is sensitive to provider pricing, which is outside the bank's control and is scheduled to change. A system whose running cost is fixed at zero carries an option value against price increases that a per-complaint subscription does not."));

B(h2("Implications for Research"));
B(p("Two implications follow for subsequent work on this corpus. Published classification results on the CFPB archive should state their export window, since Section 5.8 demonstrates that the window determines both the difficulty of the task and the ranking of methods. And absolute accuracy figures measured against consumer-selected labels should be reported with the caveat that the reference is noisy by roughly the margin estimated in Chapter 6."));

B(h2("Limitations"));
B(p("The following limitations qualify every result reported above."));
B(bullet([bold("The corpus is closed. "), run("Narrative publication ended in August 2026 and had already fallen below 4 per cent of complaints from January 2026, so these results cannot be refreshed against newer data and the most recent period is thinly represented.")]));
B(bullet([bold("The data and wages are United States specific. "), run("The complaints, the product taxonomy and the wage figures are American. For a bank operating elsewhere the break-even expressed in labels may transfer approximately; the break-even expressed in dollars will not.")]));
B(bullet([bold("The error analysis is predominantly model-assisted. "), run("183 of 203 adjudications were made with assistance from the system under test, a disclosed conflict of interest. The 45-item human audit found 82.2 per cent agreement and no self-favouring pattern, but it cannot exclude other forms of bias, and there is no second independent human rater against whom to measure the author's own consistency.")]));
B(bullet([bold("Costs rest on a 50-complaint timing sample "), run("taken from a single person, of which 84 per cent were credit-reporting complaints, so the figure principally measures the time required for that kind of complaint. Wages exclude benefits and overhead.")]));
B(bullet([bold("Five of eleven categories are thinly measured. "), run("They have fewer than 30 test complaints and the smallest has seven, yet macro F1, the primary measure, weights them equally with the largest category.")]));
B(bullet([bold("Large training sizes rest on single draws, "), run("so the shape of the learning curve above 10,000 labels carries unquantified draw-to-draw noise, and the macro F1 bracket against Flash-Lite has no repeats.")]));
B(bullet([bold("One prompt, one provider, one date. "), run("The prompt was developed on 200 development complaints with a single revision permitted, and the results reflect one provider's models at their published prices on a single day.")]));
B(bullet([bold("One classical architecture. "), run("Transformer fine-tuning might shift the macro F1 break-even substantially, and was excluded by scope.")]));

B(h2("Threats to Validity"));
B(h3("Internal validity"));
B(p("The principal threat to internal validity is test-set contamination, addressed by sealing and checksumming the splits before modelling and by excluding prompt-development and data-exploration complaints from the draws. A secondary threat is selection of a favourable run, addressed by fixing in advance that the 100,000-label model would supply the confusion matrix and per-category scores."));
B(h3("Construct validity"));
B(p("The construct being measured is routing correctness, operationalised as agreement with the consumer's selected category. Chapter 6 establishes that this operationalisation is imperfect: in roughly a third of disagreements the consumer was wrong. The construct is therefore measured with known bias, quantified but not eliminated."));
B(h3("External validity"));
B(p("Results generalise to banks operating on United States consumer complaints with a similar category mix. Section 5.8 demonstrates directly that they do not generalise across export windows of the same archive, which is strong evidence that they should not be assumed to generalise to a differently composed complaint stream."));
B(h3("Statistical conclusion validity"));
B(p("The paired bootstrap addresses test-set sampling variance only. Training-draw variance at large sizes and run-to-run variance in the language models are unmeasured, so the reported intervals are narrower than the true uncertainty."));

// ---------------- CHAPTER 8 ----------------
B(...chapter("Conclusion and Future Work"));

B(h2("Summary of Findings"));
B(p("This study compared a TF-IDF and logistic regression classifier against two zero-shot large language models on the task of routing bank complaints, pricing the classifier's labelling requirement with measured annotation time rather than an assumed figure."));
B(p("The central finding is that the break-even point is not a single number. On accuracy, the classifier overtakes the cheaper language model within a few hundred labels and matches the stronger one at around 2,000 labels, a crossing worth approximately 614 US dollars of labelling against the 674,000 complaints that the same expenditure would otherwise route. On macro F1, which weights every product category equally, the classifier does not match the stronger model at any training size measured up to 100,000 labels. A paired bootstrap establishes the accuracy result in every one of 10,000 resamples, while leaving the macro F1 gap suggestive but not statistically established, and shows no separation whatsoever on the six categories measured well enough to trust."));
B(p("A secondary finding concerns the benchmark itself. In a blind audit of 203 disagreements, the consumer's own label was wrong approximately as often as the model was, and a further quarter of cases concerned two products genuinely. Absolute accuracy figures on this corpus therefore understate every method by roughly 5 to 12 percentage points."));
B(p("A third finding, methodological in character, is that the composition of this archive depends heavily on which export window is selected, to the point that the same code and the same prompt produce a different break-even and a different ranking on a six-month window than on a three-year one."));

B(h2("Recommendations"));
B(p("For a bank with labelled complaint history available, label approximately 2,000 past complaints and deploy the classifier, with the two qualifications set out in Section 7.2 attached. For a newly launched product category with no history, deploy the language model immediately and accumulate labelled examples until the classifier becomes viable. Make the decision per category rather than per institution."));
B(p("For researchers working on this corpus, state the export window, and treat the consumer-selected label as a noisy reference rather than as ground truth."));

B(h2("Future Work"));
B(p("Five extensions follow directly from the limitations in Section 7.5."));
B(bullet("Repeat the large training sizes with multiple draws, so that the flattening of the learning curve above 10,000 labels can be distinguished from draw-to-draw noise with confidence."));
B(bullet("Add a fine-tuned transformer as a third method. The macro F1 break-even against the stronger language model is the result most likely to shift, since the classifier's weakness is concentrated in categories where semantic generalisation from few examples would help most."));
B(bullet("Repeat the error-analysis adjudication entirely by hand, with two independent raters and a measured inter-rater agreement, removing the conflict of interest disclosed in Section 6.3 rather than bounding it."));
B(bullet("Test the hybrid deployment proposed in Section 7.3 — classifier for established categories, language model for new ones, with a confidence threshold governing escalation — which this study reasons towards but does not evaluate."));
B(bullet("Extend the labelling-time measurement to multiple annotators and a category-stratified sample, so that the cost figure is not dominated by the time taken for the single largest category."));

B(h2("Closing Remark"));
B(p("The question this project was set was which method is better. The answer it reached is that the question is incomplete without a volume and a measure attached to it. Where labelled history exists, the trained classifier is both more accurate on the complaints that dominate the queue and vastly cheaper to run. Where it does not, the language model works from the first complaint, and no amount of break-even arithmetic substitutes for that."));

// ---------------- REFERENCES ----------------
B(...chapter("References", { unnumbered: true }));
const REFS = [
  "Consumer Financial Protection Bureau, “CFPB Consumer Complaint Database narratives archive,” FOIA Electronic Reading Room, 2026. [Online]. Available: https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/",
  "Consumer Financial Protection Bureau, “Consumer Complaint Database: field reference,” 2026. [Online]. Available: https://cfpb.github.io/api/ccdb/fields.html",
  "S. Vajjala, “Text classification in the LLM era: where do we stand?” arXiv preprint arXiv:2502.11830, 2026.",
  "“Cost-aware model selection for text classification: multi-objective trade-offs between fine-tuned encoders and LLM prompting in production,” arXiv preprint arXiv:2602.06370, 2026.",
  "M. J. J. Bucher and M. Martini, “Fine-tuned ‘small’ LLMs (still) significantly outperform zero-shot generative AI models in text classification,” arXiv preprint arXiv:2406.08660, 2025.",
  "“From complaint narratives to monetary relief: a hybrid machine learning framework for CFPB consumer complaints,” arXiv preprint arXiv:2606.22664, 2026.",
  "F. Pedregosa et al., “Scikit-learn: machine learning in Python,” Journal of Machine Learning Research, vol. 12, pp. 2825–2830, 2011.",
  "Scikit-learn developers, “Metrics and scoring: quantifying the quality of predictions,” scikit-learn user guide, sec. 3.3. [Online]. Available: https://scikit-learn.org/stable/modules/model_evaluation.html",
  "U.S. Bureau of Labor Statistics, “Occupational employment and wage statistics, May 2025: depository credit intermediation (NAICS 5220A1),” 2026. [Online]. Available: https://www.bls.gov/oes/",
  "Google, “Gemini API pricing,” Google AI for Developers, accessed 16 Nov. 2026. [Online]. Available: https://ai.google.dev/pricing",
  "B. Efron and R. J. Tibshirani, An Introduction to the Bootstrap. New York, NY, USA: Chapman and Hall, 1993.",
  "J. Cohen, “A coefficient of agreement for nominal scales,” Educational and Psychological Measurement, vol. 20, no. 1, pp. 37–46, 1960.",
];
REFS.forEach((r, i) => B(new Paragraph({
  spacing: { line: 300, after: 120 },
  indent: { left: 440, hanging: 440 },
  alignment: AlignmentType.JUSTIFIED,
  children: [new TextRun({ text: `[${i + 1}]\t${r}`, size: 24, font: "Times New Roman" })],
})));

// ---------------- APPENDICES ----------------
B(...chapter("Appendix A: Product Category Definitions", { unnumbered: true }));
B(p("The eleven categories of the CFPB taxonomy in force from September 2023, as presented to the language models in the prompt."));
B(table(
  ["Category", "Covers"],
  [
    ["Credit reporting", "Credit reports, credit scores, disputes with credit bureaus, inaccurate information on a report"],
    ["Debt collection", "Attempts to collect a debt, collection agency conduct, validation of debts"],
    ["Checking or savings account", "Deposit accounts, overdrafts, account closures, holds on funds"],
    ["Credit card", "Credit card accounts, billing disputes, rewards, interest and fees"],
    ["Money transfer / virtual currency", "Domestic and international transfers, mobile wallets, virtual currency"],
    ["Mortgage", "Home loans, servicing, escrow, modification, foreclosure"],
    ["Vehicle loan or lease", "Auto finance, leases, repossession"],
    ["Student loan", "Federal and private student loans, servicing, repayment plans"],
    ["Payday / title / personal loan", "Short-term and instalment consumer lending"],
    ["Prepaid card", "Prepaid and gift cards, payroll cards, government benefit cards"],
    ["Debt or credit management", "Credit counselling, debt settlement and related services"],
  ],
  [2900, 5766]
));

B(...chapter("Appendix B: The Frozen Prompt (Version 2)", { unnumbered: true }));
B(p("The prompt below was accepted under the pre-registered rule described in Section 4.4, hashed, frozen and executed once against the test set. The category descriptions in Appendix A were supplied inline with the category list."));
B(p("Structure of the prompt: a single instruction establishing the task as routing a consumer complaint at a bank; the eleven category names each followed by a one-line description; the complaint narrative; and a closing instruction to respond with the category name alone and nothing else. Temperature was set to zero and reasoning to the minimum available level on both models."));
B(p("The complete prompt text, its SHA-256 hash, the rejected version 3, and the development-set scores for all three versions are retained in the project repository under notes/prompts.md and prompts/."));

B(...chapter("Appendix C: Complete Results", { unnumbered: true }));
B(p("Table 5.1 reports all eight training sizes and both language models. The per-run figures underlying the averaged small sizes are given below, since the spread at these sizes is material to the break-even argument in Section 5.3."));
B(table(
  ["Training size", "Run 1", "Run 2", "Run 3", "Mean"],
  [
    ["100 labels (accuracy)", "0.7555", "0.7470", "0.7605", "0.7543"],
    ["500 labels (accuracy)", "0.8215", "0.8130", "0.8195", "0.8180"],
    ["2,000 labels (accuracy)", "0.8335", "0.8295", "0.8480", "0.8370"],
    ["100 labels (macro F1)", "0.2131", "0.2008", "0.2158", "0.2099"],
    ["500 labels (macro F1)", "0.3802", "0.3601", "0.3754", "0.3719"],
    ["2,000 labels (macro F1)", "0.4988", "0.4901", "0.5144", "0.5011"],
  ],
  [2600, 1500, 1500, 1500, 1566]
));
B(p("The run at 2,000 labels scoring 0.8295 on accuracy is the draw that falls below Gemini Flash's 0.8315, and is the basis for the qualification attached to the recommendation in Section 7.2."));

B(...chapter("Appendix D: Reproduction", { unnumbered: true }));
B(p("The project repository contains the data-preparation scripts, the training and evaluation code, the frozen prompt, the sealed-split checksums, the raw per-complaint predictions for every method, the labelling timing logs, the error-analysis queue and verdicts, and the scripts that generate every figure and table in this report."));
B(p("All random operations use fixed seeds, recorded in the code: seed 42 for the split draws, per-run seeds for the training draws, seed 20261118 for the bootstrap and seed 20261123 for the audit sample. Given the same CFPB export files, every number in this report is reproducible."));
B(p("The raw CFPB export files are not redistributed in the repository, both because of their size and because the archive is the regulator's to distribute. They remain available from the source cited in reference [1]."));

B(...chapter("Appendix E: Log of Disclosed Deviations", { unnumbered: true }));
B(p("This appendix consolidates every departure from the pre-registered design, each of which is also reported at the point in the text where it arises. It is provided so that a reader may assess the study's execution without reconstructing it from the narrative."));
B(table(
  ["Deviation", "Section", "Resolution"],
  [
    ["Test set initially drawn stratified on product rather than at random, contrary to the brief", "3.6", "Stratified set archived; test set redrawn at random; the cost in thin categories is reported"],
    ["First labelling trial produced 22 of 50 responses faster than reading speed", "4.5", "Trial discarded and deleted; second sample drawn excluding the first trial's complaints"],
    ["183 of 203 error-analysis items adjudicated with model assistance rather than by hand", "6.3", "Disclosed as a conflict of interest; 45-item blind hand audit conducted and reported"],
    ["Pre-registered 5% threshold for rubric revision exceeded (8.4% flagged)", "6.5", "Reported as a fourth verdict category with justification, and recorded as a departure"],
    ["Single draws used at training sizes above 2,000", "4.3", "Acknowledged as a limitation; affected comparisons are not over-interpreted"],
  ],
  [3400, 1100, 4166]
));

// ======================= LISTS AND TOC ASSEMBLY =======================
// Body headings into the table of contents
const bodyToc = headings
  .filter((h) => !TOC_ENTRIES.some(([t]) => t === h.text))
  .map((h) => tocLine(h.text, pg(h.text), h.level));

// Splice body TOC entries in after the front-matter entries
fm.splice(tocInsertIndex, 0, ...bodyToc);

// List of Figures
fm.push(...A4.chapter("List of Figures", { unnumbered: true }));
figures.forEach((f) => fm.push(tocLine(f, pg(f), 2)));

// List of Tables
fm.push(...A4.chapter("List of Tables", { unnumbered: true }));
tables.forEach((t) => fm.push(tocLine(t, pg(t), 2)));

// List of Abbreviations
fm.push(...A4.chapter("List of Abbreviations", { unnumbered: true }));
fm.push(table(
  ["Abbreviation", "Expansion"],
  [
    ["API", "Application Programming Interface"],
    ["BLS", "United States Bureau of Labor Statistics"],
    ["CFPB", "Consumer Financial Protection Bureau (United States)"],
    ["F1", "Harmonic mean of precision and recall"],
    ["IDF", "Inverse Document Frequency"],
    ["LLM", "Large Language Model"],
    ["MAIB", "Master of Artificial Intelligence in Business"],
    ["Macro F1", "Unweighted mean of per-category F1 scores"],
    ["NAICS", "North American Industry Classification System"],
    ["RQ", "Research Question"],
    ["SHA-256", "Secure Hash Algorithm, 256-bit"],
    ["TF-IDF", "Term Frequency–Inverse Document Frequency"],
  ],
  [2600, 6066]
));

// ======================= WRITE =======================
const doc = buildDoc({ titlePage, frontMatter: fm, bodyChildren: body });
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT + "Research_Report.docx", buf);
  // Record the heading/caption labels so pass 2 can resolve page numbers.
  fs.writeFileSync(OUT + "labels.json", JSON.stringify({
    front: TOC_ENTRIES.map(([t]) => t),
    body: headings.map((h) => h.text),
    figures, tables,
  }, null, 1));
  console.log("written:", buf.length, "bytes;", headings.length, "headings,",
    figures.length, "figures,", tables.length, "tables");
});
