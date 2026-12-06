const T = require("./ieee_a4.js");
const {
  Packer, title, authorBlock, twoAuthorBlock, abstractBlock, h1, h1u, h2, resetNums,
  p, run, bold, ital, bullet, table, tableCaption, resetTables,
  figure, figCaption, resetFigs, referenceList, ref, buildDoc, COL_WIDTH,
} = T;
const fs = require("fs");
const R = "/home/claude/complaint-routing-llm-vs-classifier/results/";

resetNums(); resetTables(); resetFigs();

// ============================ FRONT MATTER ============================
const front = [
  title("Complaint Routing at a Bank: A Cost-Aware Comparison of a Classical Text Classifier and Zero-Shot Large Language Models"),
  ...twoAuthorBlock(
    [
      "Shaik Wajid Ali",
      "Master of Artificial Intelligence in Business",
      "S P Jain School of Global Management",
      "Dubai, United Arab Emirates",
      "wajid.am25dxb013@spjain.org",
    ],
    [
      "Debashis Guha",
      "Director, Master of Artificial Intelligence in Business",
      "Chair, Centre for Research on Technology in Business",
      "S P Jain School of Global Management",
      "debashis.guha@spjain.org",
    ]
  ),
  ...abstractBlock(
    "A bank must route every written complaint to the product team that handles it. " +
    "This paper compares two automation options on the same sealed test set of 2,000 United States " +
    "consumer complaints: a TF-IDF and logistic regression classifier trained on labelled history, and two " +
    "zero-shot large language models used with no training. The novel element is that the classifier's cost " +
    "includes measured human labelling time, so the two options are compared at the point where their total " +
    "costs cross rather than on accuracy alone. Labelling was timed at 46.0 seconds per complaint, priced at " +
    "a published bank wage. The classifier reaches 0.869 accuracy and 0.698 macro F1 at 100,000 labels, " +
    "against 0.832 and 0.742 for the stronger language model. The two break-even points point in opposite " +
    "directions: on accuracy the classifier overtakes both models within a few thousand labels, while on " +
    "macro F1 it never matches the stronger model at any size measured. A paired bootstrap separates the " +
    "accuracy result but not the macro F1 result. A blind audit of 203 disagreements finds that in about a " +
    "third of them the consumer's own label, not the model, was wrong.",
    "text classification, large language models, TF-IDF, logistic regression, cost analysis, complaint routing, consumer finance, zero-shot learning"
  ),
];

// ============================ BODY ============================
const body = [];
const A = (...xs) => body.push(...xs);

// ---------------- I. INTRODUCTION ----------------
A(h1("Introduction"));
A(p("A large retail bank receives thousands of written complaints every day. Each one must reach the product team that can resolve it: a mortgage complaint to the mortgage team, a card dispute to the cards team. Misrouting costs time, and in regulated markets it costs compliance deadlines. Automating this routing is therefore a concrete operational problem rather than a benchmark exercise."));
A(p("Two families of solution are available, and they fail in opposite directions. A classical supervised classifier is almost free to run once trained, but it cannot start without labelled examples, and producing those labels costs staff time. A large language model (LLM) prompted with the category list needs no labelled history and works on a brand-new product category immediately, but it charges for every complaint it routes, forever."));
A(p([
  run("Stated this way, the useful question is not which approach is more accurate in the abstract. It is "),
  ital("where the two cross"),
  run(": how many labelled examples the classifier needs before it matches the LLM, and what those labels cost relative to the LLM's per-complaint price. That number converts a model comparison into a decision an operations manager can act on."),
]));
A(p("This paper answers three questions on a single sealed test set drawn from the United States Consumer Financial Protection Bureau (CFPB) complaint archive:"));
A(bullet("How accurate is each approach, measured both overall and with every product category weighted equally?"));
A(bullet("What does each cost per 1,000 complaints once the cost of labelling training data is included?"));
A(bullet("How many labelled examples does the classifier need before it matches the LLM?"));
A(p([
  bold("Contribution. "),
  run("The learning-curve method, the framing of annotation as a cost to be weighed against model price, and the auditing of labels that a benchmark treats as ground truth all have precedents. What this paper adds is the combination applied to the CFPB complaint data: a break-even analysis between a trained classifier and a zero-shot LLM in which the classifier's cost includes "),
  ital("measured"),
  run(" labelling time rather than an assumed figure, together with a blind audit of the reference labels themselves. That is the claim made here, and no more."),
]));

// ---------------- II. RELATED WORK ----------------
A(h1("Related Work"));
A(p([
  run("Vajjala's survey of text classification in the LLM era [3] reports a consistent pattern across tasks: zero-shot LLMs are competitive on subjective tasks such as sentiment, but trained supervised models continue to lead on topic classification, where the label set is defined by an organisation rather than by general language. Complaint routing is a topic-classification task of exactly that kind: the eleven CFPB product categories are an administrative taxonomy, not a natural linguistic distinction."),
]));
A(p("A controlled comparison by Bucher and Martini [5] reaches a stronger version of the same conclusion, finding that fine-tuned small models significantly outperform zero-shot generative models on text classification. Their comparison, however, is on accuracy, and does not price the annotation that the fine-tuned model requires."));
A(p("Closest in spirit to this paper is the cost-aware model-selection work of [4], which treats the choice between a fine-tuned encoder and LLM prompting as a multi-objective trade-off in production, explicitly including inference price. That study prices inference but takes the labelled corpus as given. The present paper inverts that emphasis: inference price is easy to look up, whereas the labelling cost that the classifier route actually incurs is the quantity a bank cannot find in a price list, and so is the one measured here."));
A(p("Work specific to the CFPB corpus has largely pursued downstream prediction rather than routing. A recent hybrid framework [6] predicts monetary relief from complaint narratives. Several open implementations classify CFPB complaints by product, but report accuracy on self-selected windows of the archive without stating the export range, which, as Section III shows, is sufficient to change the task."));
A(p("Two gaps follow. First, no study we found prices the classifier route with measured annotation time on this corpus. Second, the CFPB product label is consumer-selected and is treated as ground truth throughout the literature, with no published estimate of how often it is wrong. Section VI addresses the second gap directly."));

// ---------------- III. DATA ----------------
A(h1("Data"));

A(h2("Source and Filtering"));
A(p("The data is the CFPB Consumer Complaint Database narratives archive [1]. Following the project brief, only complaints received after August 2023 are retained, because the CFPB changed its product taxonomy at that point and mixing the old and new category sets would make the labels inconsistent. Only complaints carrying a consumer-published narrative are retained, since the narrative is the model input."));
A(p("The final window is September 2023 to August 2026: 17 export files holding 13,495,502 complaints, of which 2,323,440 carry a narrative. De-duplication on Complaint ID removed none. Narratives have a median length of 114 words, a 90th percentile of 357 and a maximum of 6,617. The redaction masks the CFPB inserts to remove personal details are left in the text as published."));
A(p("Two data-quality findings are worth recording because both would have corrupted the results silently. Sixteen export files write dates in ISO form while the August 2026 export uses day-first form; parsing with a single assumed format raises no error and instead turns the mismatched dates into nulls, dropping a whole month. The format is therefore detected per file. Separately, an initial extraction ran twice and produced a duplicate copy of every file; loaded as-is, the same complaint could have entered both the training pool and the test set, inflating every score."));
A(p("Narrative publication also wound down before it stopped. The share of complaints carrying a published narrative held between 24 and 34 per cent through August 2025, fell below 4 per cent from January 2026, and the August 2026 export contains a single published narrative in 667,140 complaints. The CFPB ended narrative publication on 14 August 2026, so the corpus is closed and the data is weighted towards 2023 to 2025."));

A(h2("The Category Mix Depends on the Window"));
A(p("The most consequential property of this archive is that the same source, filtered by the same code, presents a materially different problem depending on which exports are used. Over the six exports from March to August 2026, credit reporting is 4.10 per cent of complaints and debt collection is the largest category at 32.7 per cent, giving a majority-class accuracy of 0.318. Over the full seventeen-export window used here, credit reporting is 71.7 per cent and the majority-class baseline rises to 0.719."));
A(p("This is not a descriptive footnote. It changes what accuracy means, since a model that reads nothing and always answers \"credit reporting\" already scores 0.719 on the long window. It changes the dominant error, which in the long window is the credit-reporting against debt-collection boundary for every method tested. And it makes published CFPB classification results difficult to compare unless they state their export range. Table I gives the distribution of the long window alongside the number of each category that fell into the test set."));

A(tableCaption("Category Distribution and Test Counts, September 2023 to August 2026"));
A(table(
  ["Product category", "Complaints", "Share", "Test n"],
  [
    ["Credit reporting", "1,665,304", "71.7%", "1,437"],
    ["Debt collection", "222,885", "9.59%", "183"],
    ["Checking or savings", "110,963", "4.78%", "101"],
    ["Credit card", "109,519", "4.71%", "92"],
    ["Money transfer", "87,880", "3.78%", "70"],
    ["Mortgage", "38,031", "1.64%", "31"],
    ["Vehicle loan or lease", "27,387", "1.18%", "25"],
    ["Student loan", "26,804", "1.15%", "25"],
    ["Payday / personal loan", "18,797", "0.81%", "18"],
    ["Prepaid card", "10,286", "0.44%", "11"],
    ["Debt or credit management", "5,584", "0.24%", "7"],
  ],
  [1700, 1150, 850, 1166]
));

A(h2("Test, Development and Training Sets"));
A(p("The test set is 2,000 complaints drawn uniformly at random with a fixed seed, and the development set is a further 200 drawn the same way. The remaining 2,321,240 complaints form the training pool. The three sets are disjoint, and their SHA-256 checksums were committed to version control before any model was scored, so no result in this paper could have been produced by re-drawing a more favourable test set."));
A(p("An earlier version of the test set was drawn stratified on product, which pins each category's test count and reduces variance in the per-category scores. The brief specifies a random draw, and the deviation had not been agreed in advance, so the set was redrawn at random and the stratified version archived. The cost of that choice is visible in the right-hand column of Table I: only six of the eleven categories have at least 30 test complaints, and the smallest has seven. In that category a single complaint changing status moves its F1 by roughly 14 points and the overall macro F1 by roughly 1.3. Per-category results are therefore always reported next to their test counts."));
A(p("Two groups of complaints were deliberately excluded from the test and development draws and placed in the training pool: 200 complaints used to design the prompt during an earlier phase, and eleven complaints read while describing the data. Scoring either would have allowed information from development to leak into the test result."));

// ---------------- IV. METHODOLOGY ----------------
A(h1("Methodology"));

A(h2("Evaluation Measures"));
A(p("Four measures are reported for every method on the same 2,000 test complaints: accuracy, macro F1, cost per 1,000 complaints, and time per 1,000 complaints. Each method also produces a confusion matrix."));
A(p([
  bold("Macro F1 is the primary measure"),
  run(", with accuracy reported alongside it. Macro F1 is the unweighted mean of the eleven per-category F1 scores. With one category at 71.7 per cent of the test set, accuracy is dominated by that category and a model can score well while failing every minority product. Macro F1 gives a rare category the same weight as a common one, which is the question the bank's decision turns on. Because five categories are thin, a secondary macro F1 over the six categories with at least 30 test complaints is also reported; the two differ enough to change the ranking, which Section V-C shows."),
]));

A(h2("Method A: TF-IDF and Logistic Regression"));
A(p("Each narrative is converted to TF-IDF features over word unigrams and bigrams, with a minimum document frequency of two, sublinear term-frequency scaling and a cap of 200,000 features. A multinomial logistic regression with balanced class weights is fitted on these features."));
A(p("Eight training sizes were used: 100, 500, 2,000, 10,000, 20,000, 30,000, 50,000 and 100,000 labelled complaints, each drawn at random from the training pool. At the three smallest sizes the draw is repeated three times and the results averaged, so that the sampling variation which dominates small training sets is visible rather than hidden. Larger sizes use a single draw."));
A(p("The confusion matrix and per-category scores for Method A are taken from the largest size, 100,000, a choice fixed in advance. Selecting instead the run with the best test score would have constituted a small but real look at the test set. Running cost is close to zero and prediction time is under a tenth of a second per 1,000 complaints."));

A(h2("Method B: Zero-Shot Large Language Models"));
A(p("Two models from a single provider were used, as the brief requires one inexpensive and one more capable: gemini-3.5-flash-lite at its minimal reasoning setting, and gemini-3.8-flash at its lowest available reasoning setting. Both run at temperature zero. The lowest reasoning level was chosen in each case because reasoning tokens are billed as output and the task is single-label routing rather than multi-step inference."));
A(p("The prompt lists the eleven categories, each with a one-line description, and asks for the category name alone. Every response is checked for an exact match against the category list after stripping surrounding whitespace. Anything else is counted as invalid and scored as wrong; invalid answers are never silently corrected. In the final test runs Flash-Lite produced one invalid answer out of 2,000 and Flash produced none."));
A(p([
  bold("Prompt discipline. "),
  run("Prompt design used the 200-complaint development set only, never the test set. A rule for accepting a revision was written down "),
  ital("before"),
  run(" any revision was run: adopt the new version only if development macro F1 improves by at least 0.02 on both models with no accuracy drop on either. Version v2 met that rule, improving development macro F1 by 0.045 on Flash-Lite and 0.043 on Flash. A third version was then tried under the same rule: it raised Flash-Lite's development macro F1 by 0.021 but lowered Flash's by 0.065 and its accuracy by 0.030, so it was rejected and v2 retained. The accepted prompt was hashed, frozen, and run once on the test set. No version was tried after that point, which bounds how far the prompt could have been fitted to the 200 development complaints."),
]));
A(p("Cost per 1,000 complaints is computed from recorded token counts at the provider's published prices on the day of the run, not from the amount actually paid after promotional credits, because the question is what a bank would pay. Time per 1,000 is the mean single-call latency multiplied by 1,000; wall-clock time is not used because it includes retry back-off and an account spending-cap pause, which measure the account rather than the method."));

A(h2("Labelling Cost"));
A(p("Labelling cost is the quantity that makes the comparison meaningful, and it was measured rather than assumed. The author labelled 50 complaints drawn at random from the training pool on a timed page that counted only active time and concealed the consumer's label. The mean was 46.0 seconds per complaint and the median 25.9 seconds, over 38.3 minutes of active time, at a median reading speed of 192 words per minute."));
A(p("The mean is used for the headline figures, because labelling cost is a total over every complaint and the long narratives are part of what a bank pays for; the median is carried through as a sensitivity. An earlier trial of 50 complaints was discarded and deleted because 22 of its 50 answers arrived faster than 500 words per minute, which is faster than the text can be read, so it did not measure reading and deciding. The second sample excluded the first trial's complaints."));
A(p("Wages are the United States Bureau of Labor Statistics Occupational Employment and Wage Statistics hourly means for May 2025, banks and credit unions [9]: 24.01 dollars for Customer Service Representatives, used as the main case, and 46.79 dollars for Compliance Officers, used as a high case. These are wages only; a bank's true cost including benefits and overhead is higher, which is stated rather than adjusted because a markup would require its own source. Labelling cost is therefore 307 dollars per 1,000 labels in the main case and 598 dollars in the high case, with 173 dollars per 1,000 at the median time and main wage."));

A(h2("Break-Even Definition"));
A(p("The break-even size for a given LLM and a given measure is the first measured training size at which Method A reaches that LLM's score and remains at or above it at every larger size. Results are reported as a measured bracket, which is the primary answer, together with a log-linear interpolation between the bracketing sizes that is always labelled as interpolated. Where the LLM's score sits closer to the lower size's mean than half the spread of that size's three draws, the crossing lies inside the noise and no interpolated figure is quoted. Where any individual draw at the upper size falls below the LLM, the crossing is reported as occurring \"around\" that size rather than \"by\" it. Each break-even is then converted to money as the labelling cost of N labels divided by the LLM's cost per 1,000, which gives the number of complaints the same money would route through that LLM."));

// ---------------- V. RESULTS ----------------
A(h1("Results"));

A(h2("Overall Comparison"));
A(tableCaption("Accuracy, Macro F1, Cost and Speed on the Same 2,000-Complaint Test Set"));
A(table(
  ["Method", "Labels", "Acc.", "Macro F1", "Cost / 1,000", "s / 1,000"],
  [
    ["Majority class", "0", "0.719", "—", "—", "—"],
    ["Method A", "100", "0.754", "0.210", "$31 once", "0.06"],
    ["Method A", "500", "0.818", "0.372", "$153 once", "0.07"],
    ["Method A", "2,000", "0.837", "0.501", "$614 once", "0.08"],
    ["Method A", "10,000", "0.865", "0.658", "$3,070 once", "0.08"],
    ["Method A", "20,000", "0.864", "0.661", "$6,140 once", "0.09"],
    ["Method A", "30,000", "0.867", "0.690", "$9,200 once", "0.10"],
    ["Method A", "50,000", "0.869", "0.691", "$15,300 once", "0.10"],
    ["Method A", "100,000", "0.869", "0.698", "$30,700 once", "0.09"],
    ["Flash-Lite", "0", "0.760", "0.668", "$0.228 each time", "857"],
    ["Flash", "0", "0.832", "0.742", "$0.910 each time", "2,858"],
  ],
  [1100, 700, 600, 780, 1086, 600]
));
A(p("Table II gives the headline comparison. Method A's figures at 100, 500 and 2,000 labels are means of three draws. Cost for Method A is the one-off labelling cost at the main wage; running cost is negligible. Cost for the LLMs is charged on every complaint routed, in perpetuity."));
A(p([
  bold("The classifier's learning curve flattens. "),
  run("Macro F1 rises steeply from 0.210 at 100 labels to 0.658 at 10,000, then gains only 0.040 over the next 90,000 labels, and 0.0063 from 50,000 to 100,000. Accuracy saturates earlier still, at roughly 0.865 by 10,000 labels. Sizes from 10,000 upward use a single draw, so small differences between adjacent large sizes lie within draw-to-draw noise."),
]));
A(p("The two language models agree with each other on 88.1 per cent of test complaints. Mean input is 715 tokens per complaint for both. Flash costs almost four times as much as Flash-Lite for two reasons: its published prices are 2.5 times higher for input and 1.5 times for output, and it additionally consumes roughly 94 reasoning tokens per complaint, which are billed at the output rate. It is also 3.3 times slower per call."));

A(h2("Two Break-Even Points That Disagree"));
A(p("The central result of this paper is that the answer to the third research question depends on which measure the bank cares about, and that the two answers do not differ by degree. They point in opposite directions."));
A(tableCaption("Break-Even Points: Labels Method A Needs to Match Each LLM"));
A(table(
  ["Measure vs model", "Bracket", "Read as", "Cost at upper", "Same money routes"],
  [
    ["Accuracy vs Flash-Lite", "100–500", "just above 100", "$153", "673,000"],
    ["Accuracy vs Flash", "500–2,000", "around 2,000", "$614", "674,000"],
    ["Macro F1 vs Flash-Lite", "20,000–30,000", "20,000–30,000", "$9,200", "40.4 million"],
    ["Macro F1 vs Flash", "none to 100,000", "not matched", "—", "—"],
  ],
  [1250, 900, 900, 816, 1000]
));
A(p([
  bold("On accuracy, the classifier overtakes both models early. "),
  run("It passes Flash-Lite just above 100 labels: all three draws at 100 fall below Flash-Lite's 0.760 and all three at 500 are above it, but the model sits only 0.0057 above the mean at 100, less than half the spread of those draws, so no point inside the bracket can be pinned down. It passes Flash around 2,000 labels. The qualifier matters: the mean at 2,000 is 0.837 against Flash's 0.832, but one of the three draws reached only 0.8295 and so fell below Flash. A bank labelling 2,000 complaints can expect to match Flash on accuracy; it cannot be certain of it."),
]));
A(p([
  bold("On macro F1, the classifier never matches the stronger model. "),
  run("Its point estimate stays below Flash at every size measured. It does pass Flash-Lite, between 20,000 and 30,000 labels, at a labelling cost of roughly 9,200 dollars, which is the same money that would route about 40 million complaints through Flash-Lite. Against Flash the curve has simply flattened: doubling the labels from 50,000 to 100,000 adds 0.0063 and leaves the point estimate 0.044 below. More labels of the same kind are not closing the measured gap."),
]));
A(p("The near-identical equivalent volumes in the two accuracy rows of Table III, 673,000 and 674,000, are a coincidence rather than a finding: Flash costs 3.99 times Flash-Lite per complaint and its bracket ends at four times the labels, so the two factors cancel."));
A(p("The accuracy break-evens say little about rare categories, and this is easy to miss. A random draw of 500 labels contains on average about one complaint from the rarest category, and a draw of 2,000 contains about five. Only at the macro F1 break-even against Flash-Lite, 20,000 to 30,000 labels, does the rarest category reach roughly 48 to 72 examples."));

A(figure(R + "decision_chart.png", 243, 2098, 1196));
A(figCaption("Decision chart. Method A's test macro F1 against labelled examples on a log scale, with min-max bars for the three draws at the smallest sizes. The two LLMs are horizontal lines; the top axis gives the one-off labelling cost of each training size. The shaded band is the Flash-Lite bracket and the hollow circle the interpolated estimate. The gap to Flash at 100,000 labels is drawn dashed and labelled with its 95 per cent bootstrap interval, because it is suggestive rather than established."));

A(figure(R + "accuracy_chart.png", 243, 2098, 1196));
A(figCaption("Companion chart on accuracy, same layout. The dotted line is the majority-class baseline of 0.719. Against that baseline Flash-Lite's 0.760 is about four points better than reading nothing, Flash at 0.832 does real work, and Method A pulls clear of both from roughly 2,000 labels."));

A(h2("Per-Category Performance"));
A(tableCaption("Per-Category F1, With Test Counts"));
A(table(
  ["Category", "n", "Method A", "F-Lite", "Flash"],
  [
    ["Credit reporting", "1,437", "0.930", "0.847", "0.896"],
    ["Debt collection", "183", "0.736", "0.448", "0.528"],
    ["Checking or savings", "101", "0.804", "0.768", "0.838"],
    ["Credit card", "92", "0.658", "0.605", "0.735"],
    ["Money transfer", "70", "0.832", "0.797", "0.811"],
    ["Mortgage", "31", "0.824", "0.836", "0.882"],
    ["Student loan", "25", "0.793", "0.821", "0.852"],
    ["Vehicle loan or lease", "25", "0.588", "0.528", "0.712"],
    ["Payday / personal loan", "18", "0.550", "0.667", "0.722"],
    ["Prepaid card", "11", "0.737", "0.700", "0.737"],
    ["Debt or credit mgmt.", "7", "0.222", "0.333", "0.444"],
    ["Macro F1, all 11", "", "0.698", "0.668", "0.742"],
    ["Macro F1, 6 with n≥30", "", "0.797", "0.717", "0.782"],
  ],
  [1500, 560, 950, 900, 956]
));
A(p([
  run("Table IV locates Flash's macro F1 advantage precisely. It comes from the five smallest categories, where Flash beats Method A in every one except a tie on prepaid card. Among the six categories with at least 30 test complaints "),
  bold("the ranking reverses: Method A scores 0.797 against Flash's 0.782."),
  run(" The language model's advantage is therefore concentrated in categories measured on 7 to 25 complaints, 86 complaints out of 2,000, which is precisely where measurement is weakest."),
]));
A(p("The clearest well-measured gap runs the other way. On debt collection, with 183 test complaints, Method A scores 0.736 against 0.528 for Flash and 0.448 for Flash-Lite. The cause is visible in the confusion matrices: both language models send large numbers of credit-reporting complaints that happen to mention a debt or a collection account to debt collection instead, 250 for Flash-Lite and 161 for Flash, against 75 for Method A. Each is a false positive that depresses debt collection's precision. The classifier, trained on how consumers actually assign these complaints, has learned the boundary as consumers draw it, while the language models apply their own reading of the category names. Which of the two draws it better is the subject of Section VI."));

A(h2("Statistical Significance"));
A(p("To test whether these gaps exceed sampling noise, the 2,000 test complaints were resampled with replacement 10,000 times with a fixed seed. The same resample is applied to all three methods on each iteration, so differences are paired and the variance arising from which complaints happen to be in the test set is shared rather than counted twice. Where a resample contained no complaint of a given category, that category's F1 is undefined and it is dropped from that resample's macro average for all three methods; this occurred in 9 of 10,000 resamples, always for the seven-complaint category."));
A(tableCaption("Paired Bootstrap, 10,000 Resamples"));
A(table(
  ["Paired difference", "Point", "95% interval", "Ahead"],
  [
    ["Flash − A, macro F1 all 11", "+0.044", "−0.001 to +0.094", "97.1%"],
    ["Flash − A, macro F1 6 large", "−0.015", "−0.042 to +0.012", "12.9%"],
    ["Flash − A, accuracy", "−0.037", "−0.054 to −0.021", "0.0%"],
    ["A − F-Lite, macro F1 all 11", "+0.030", "−0.017 to +0.075", "89.2%"],
    ["A − F-Lite, macro F1 6 large", "+0.081", "+0.054 to +0.109", "100.0%"],
    ["A − F-Lite, accuracy", "+0.109", "+0.091 to +0.127", "100.0%"],
  ],
  [1850, 740, 1430, 846]
));
A(p("Table V is where the two halves of the headline result separate. Method A here is the 100,000-label model."));
A(bullet([
  bold("Accuracy is established. "),
  run("Method A is ahead of Flash in every one of 10,000 resamples and ahead of Flash-Lite in every one. Neither ranking reverses even once."),
]));
A(bullet([
  bold("The macro F1 gap is not. "),
  run("Flash leads in 97.1 per cent of resamples, but the 95 per cent interval includes zero, missing it by 0.001. The sign flips in 2.9 per cent of resamples. Both \"Flash wins\" and \"there is no difference\" overstate what the data shows; the honest description is suggestive but not established."),
]));
A(bullet([
  bold("On well-measured categories there is no separation. "),
  run("Over the six categories with at least 30 test complaints, Method A's 0.015 lead over Flash also includes zero. Against Flash-Lite, however, Method A is clearly ahead on every measure."),
]));
A(p("Two limits on these intervals should be stated. They reflect only which complaints happen to fall in the test set. They do not cover variation from which 100,000 training complaints Method A drew, since only one draw was taken at that size, nor variation across repeated LLM runs."));

A(figure(R + "confusion_matrices.png", 243, 3584, 1290));
A(figCaption("Confusion matrices for the three methods on the same 2,000 test complaints. Counts, with shading giving the share of each row. The credit-reporting against debt-collection boundary dominates every method and is the single largest source of error for both language models."));

A(h2("Sensitivity of the Cost Figures"));
A(p("Every cost figure in this paper rests on a 46.0-second mean measured over 50 complaints, which is a small sample. The band running from the median time at the main wage to the mean time at the high wage, 173 to 598 dollars per 1,000 labels, is a better guide to the real range than any single point estimate. The qualitative conclusion holds at every point in that band: labelling a few thousand complaints costs hundreds of dollars, labelling the 20,000 to 30,000 needed to match Flash-Lite on macro F1 costs thousands, and both are large against routing costs of 0.228 to 0.910 dollars per 1,000 complaints."));
A(p("One forward-looking cost factor is worth recording. The published prices used here are those in force on the run date. The stronger model's input and output prices are scheduled to double on 1 January 2027, which would roughly double its cost per 1,000 complaints and halve every equivalent-volume figure in Table III."));

A(h2("The Result Depends on the Data Window"));
A(p("Because Section III-B showed that the category mix changes with the export range, the comparison was also completed on the six-month window, with its own sealed test set and the same frozen prompt. Methods are compared only within a window, never across windows."));
A(tableCaption("Six-Month Against Three-Year Window"));
A(table(
  ["Quantity", "Six months", "Three years"],
  [
    ["Majority-class accuracy", "0.318", "0.719"],
    ["Method A at 10,000 (acc. / F1)", "0.809 / 0.741", "0.865 / 0.658"],
    ["Method A at 50,000 (acc. / F1)", "0.837 / 0.781", "0.869 / 0.691"],
    ["Flash-Lite (acc. / F1)", "0.828 / 0.753", "0.760 / 0.668"],
    ["Flash (acc. / F1)", "0.843 / 0.766", "0.832 / 0.742"],
  ],
  [2100, 1350, 1416]
));
A(p("The contrast in Table VI is stark. On six months of data, Method A's macro F1 was still rising at 50,000 labels and had already passed both language models. On three years it flattens with its point estimate below Flash. The same method, the same code and the same prompt produce a different break-even on a different window. The leading candidate explanation is the category mix: when categories are weighted equally, the mix determines which categories are thin, and the long window makes five of eleven very thin indeed."));

// ---------------- VI. ERROR ANALYSIS ----------------
A(h1("Error Analysis: Auditing the Reference Labels"));
A(p("Every score in this paper treats the consumer's chosen product as correct. Consumers select that category themselves, and sometimes select wrongly. When a model disagrees with the consumer, the model is sometimes the one that is right. This section estimates how often."));

A(h2("Design, and What Actually Happened"));
A(p("The design was fixed and committed before any test complaint was read. A sample of 90 Flash, 90 Flash-Lite and 60 Method A disagreements was drawn at random within each method; where two methods produced the same wrong label for the same complaint the pair was shown once, so 240 draws became 203 items. All 203 were placed in a single randomly ordered queue. Each item displayed the complaint, the consumer's label and a model's label, never which model produced it. The rubric defined three verdicts, each with a worked example from the development set: the model was wrong, the consumer's label was wrong, or the complaint genuinely concerns two products. A fourth flag recorded items that fit none of these, with a pre-registered rule that if more than 5 per cent were flagged the rubric was wrong and should be revised."));
A(p([
  bold("The review that was carried out was not the review that was planned, and the difference is disclosed here in full. "),
  run("Items 1 to 20 were adjudicated by hand. Items 21 to 203, that is 183 of the 203, were adjudicated with assistance from Gemini. The timing revealed this before any unblinding: those items were answered at roughly one every ten seconds regardless of complaint length, while the hand-reviewed items took 14 to 201 seconds and scaled with length."),
]));
A(p([
  bold("This is a conflict of interest, because Gemini is Method B in this study. "),
  run("Using it to judge whether the model or the consumer was wrong risks a lean towards readings that favour its own model family. The method key was never opened, so the adjudication remained blind to which method produced each label; the risk is a general lean, not knowledge of the source."),
]));
A(p("To measure the size of any such bias, 45 of the 183 model-assisted items were drawn at random, without opening the key, and re-adjudicated by hand on a blind page that did not display the earlier verdicts. Agreement was 37 of 45, or 82.2 per cent, with a Cohen's kappa of 0.74. The self-favouring hypothesis predicts that the model-assisted verdicts would choose \"the model was wrong\" less often than a human. They chose it more often: 19 times against 15 on the same items, and 16 against 13 on the subset whose labels came from a language model. That does not support the specific concern that motivated the audit, though 45 items cannot exclude other biases. Five of the eight disagreements were items the human judged genuinely ambiguous while the model-assisted review assigned them firmly to one side, which suggests the assisted verdicts are less willing to call a complaint ambiguous."));

A(h2("Results of the Audit"));
A(tableCaption("Verdicts on 203 Sampled Disagreements"));
A(table(
  ["Verdict", "Items", "Share (95% CI)"],
  [
    ["The model was wrong", "72", "35.5% (29.2–42.3)"],
    ["The consumer's label was wrong", "65", "32.0% (26.0–38.7)"],
    ["Genuinely two products", "49", "24.1% (18.8–30.5)"],
    ["Insufficient information to judge", "17", "8.4% (5.3–13.0)"],
  ],
  [2300, 700, 1866]
));
A(p([
  run("The headline is in the second and third rows of Table VII. "),
  bold("In only about a third of the cases where a model disagreed with the consumer was the model clearly wrong."),
  run(" In another third the consumer had chosen the wrong category, and in a further quarter the complaint genuinely concerned two products so that no single label is correct."),
]));
A(p("The fourth row records a departure from the pre-registered rule. At 8.4 per cent the flagged share exceeds the 5 per cent trigger that required the rubric to be revised and the items re-reviewed. Instead the flag is reported as a fourth category, insufficient information to judge. The reviewers' notes on these items describe very short or heavily redacted complaints that name neither candidate product; a revised three-group rubric could not resolve them, because the information is not present in the text. The departure is recorded as such rather than presented as the original design."));
A(p("Splitting by source shows that the two language models fail differently from each other. Flash-Lite is the party at fault in 43.3 per cent of its disagreements, whereas Flash at 26.7 per cent is close to Method A's 23.3 per cent. For both Flash and Method A, the consumer's label is the wrong one in exactly 40 per cent of disagreements. The cheap model does not merely make more errors than the expensive one; a larger share of its errors are genuine model errors rather than disagreements with a label that was itself wrong."));

A(h2("Adjusted Accuracy"));
A(p("If a substantial share of disagreements are consumer errors, then measured accuracy understates true accuracy. Applying each method's sampled shares to all of its test disagreements gives the ranges in Table VIII. The lower bound counts only \"the consumer's label was wrong\" as actually correct; the upper bound also counts \"genuinely two products\"."));
A(tableCaption("Measured Against Adjusted Accuracy"));
A(table(
  ["Method", "Measured", "Disagr.", "Adjusted range"],
  [
    ["Method A (100,000)", "0.869", "263", "0.921 – 0.958"],
    ["Flash", "0.832", "337", "0.899 – 0.942"],
    ["Flash-Lite", "0.760", "479", "0.827 – 0.877"],
  ],
  [1550, 850, 800, 1666]
));
A(p("Every method is better than its measured accuracy suggests, by roughly 5 to 12 points, and the ranking does not change, so the accuracy break-evens of Section V-B stand. The estimate is nonetheless rough: it adjusts only disagreements, it assumes that a consumer label the model agreed with is correct, and each share rests on 60 to 90 sampled items. Replacing the 45 audited verdicts with the hand verdicts moves any share by at most 3.4 points and changes no conclusion."));
A(p("The wider implication is that the CFPB consumer label is a noisy reference, and the noise is concentrated on the credit-reporting against debt-collection boundary, which is the largest confusion for every method. Comparisons between methods are less affected than absolute scores, because all methods are scored against the same labels, but the per-category results inherit the same noise, and they inherit it most heavily in exactly the categories where consumers most often choose between two plausible products."));

// ---------------- VII. DISCUSSION ----------------
A(h1("Discussion"));

A(h2("The Decision Rule"));
A(p("Translating these results into an operational recommendation requires care about which claim the evidence supports."));
A(p([
  bold("Recommendation. "),
  run("Label approximately 2,000 past complaints and train the classifier. At that size its mean accuracy over three draws, 0.837, matches the stronger language model's 0.832, and once trained it costs essentially nothing to run, against a per-complaint charge that never ends. Labelling 2,000 complaints costs roughly 614 dollars at the main wage, the same money that would route about 674,000 complaints through that model."),
]));
A(p([
  bold("Two qualifications must travel with that recommendation. "),
  run("First, at 2,000 labels the match is expected rather than assured: one of the three draws at that size fell marginally below Flash. The classifier's decisive accuracy advantage, the one that held in all 10,000 bootstrap resamples, is measured at 100,000 labels, where it scores 0.869 against 0.832. A bank labelling 2,000 complaints should expect parity on accuracy, not the large margin that the 100,000-label figure describes. Second, on rare categories the evidence does not separate the two methods at all. If rare-category accuracy is critical, both should be run on a sample of the bank's own complaints before committing."),
]));
A(p("For a product category with more than roughly 2,000 labelled examples, the classifier is the economical choice. For a new category with no labelled history, the language model is the only option that works immediately, and it should be used until enough examples accumulate. This is a genuine strength of the zero-shot approach that no break-even figure captures: it has no cold-start problem at all."));

A(h2("Limitations"));
A(bullet([bold("The corpus is closed. "), run("Narrative publication ended in August 2026 and had already fallen below 4 per cent of complaints from January 2026, so these results cannot be refreshed with newer data and the most recent months are thinly represented.")]));
A(bullet([bold("United States data and wages. "), run("The complaints, the product taxonomy and the wage figures are American. For a bank elsewhere the break-even in labels may transfer approximately; the break-even in dollars will not.")]));
A(bullet([bold("The error analysis is mostly model-assisted. "), run("183 of 203 adjudications were made with help from the system under test, a disclosed conflict of interest. The 45-item human audit found 82.2 per cent agreement and no self-favouring pattern, but cannot exclude other bias, and there is no second human rater.")]));
A(bullet([bold("Costs rest on a 50-complaint timing sample "), run("taken from one person, of which 84 per cent were credit-reporting complaints, so the figure mostly measures that kind of complaint. Wages exclude benefits and overhead.")]));
A(bullet([bold("Thin categories. "), run("Five of eleven categories have fewer than 30 test complaints and the smallest has seven, yet macro F1, the primary measure, weights them equally with the largest.")]));
A(bullet([bold("Single draws at large training sizes, "), run("so the shape of the learning curve above 10,000 labels carries draw-to-draw noise, and the macro F1 bracket against Flash-Lite has no repeats.")]));
A(bullet([bold("One prompt, one provider, one date. "), run("The prompt was designed on 200 development complaints with a single revision permitted, and the results reflect one provider's models and published prices on one day.")]));

// ---------------- VIII. CONCLUSION ----------------
A(h1("Conclusion"));
A(p("This paper compared a TF-IDF and logistic regression classifier against two zero-shot large language models on the task of routing bank complaints, pricing the classifier's labelling requirement with measured annotation time rather than an assumption."));
A(p("The central finding is that the break-even point is not a single number. On accuracy, the classifier overtakes the cheap language model within a few hundred labels and matches the stronger one at around 2,000, a crossing worth roughly 614 dollars of labelling against the 674,000 complaints that money would otherwise route. On macro F1, which weights every product category equally, the classifier never matches the stronger model at any size measured up to 100,000 labels. A paired bootstrap establishes the accuracy result in every one of 10,000 resamples while leaving the macro F1 gap suggestive but not established, and shows no separation at all on the six categories that are well enough measured to trust."));
A(p("A secondary finding concerns the benchmark itself. In a blind audit of 203 disagreements, the consumer's own label was wrong about as often as the model was, and a further quarter of cases concerned two products genuinely. Absolute accuracy figures on this corpus therefore understate every method by roughly 5 to 12 points, and any study reporting a single accuracy number against consumer-selected CFPB labels is measuring something noisier than it appears."));
A(p("For practice the implication is that a bank should choose by category rather than by method. Where labelled history exists, the trained classifier is both more accurate on the complaints that dominate the queue and vastly cheaper to run. Where it does not, the language model works from the first complaint, and no amount of break-even arithmetic substitutes for that."));

// ---------------- ACKNOWLEDGMENT ----------------
A(h1u("Acknowledgment"));
A(p("The authors thank the Centre for Research on Technology in Business at S P Jain School of Global Management for supporting this work, and the United States Consumer Financial Protection Bureau for publishing the complaint narratives archive on which it depends."));

// ---------------- REFERENCES ----------------
A(h1u("References"));
A(...referenceList([
  [ref("Consumer Financial Protection Bureau, \"CFPB Consumer Complaint Database narratives archive,\" FOIA Electronic Reading Room, 2026. [Online]. Available: https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/")],
  [ref("Consumer Financial Protection Bureau, \"Consumer Complaint Database: field reference,\" 2026. [Online]. Available: https://cfpb.github.io/api/ccdb/fields.html")],
  [ref("S. Vajjala, \"Text classification in the LLM era: where do we stand?\" "), ref("arXiv preprint", { italics: true }), ref(" arXiv:2502.11830, 2026.")],
  [ref("\"Cost-aware model selection for text classification: multi-objective trade-offs between fine-tuned encoders and LLM prompting in production,\" "), ref("arXiv preprint", { italics: true }), ref(" arXiv:2602.06370, 2026.")],
  [ref("M. J. J. Bucher and M. Martini, \"Fine-tuned 'small' LLMs (still) significantly outperform zero-shot generative AI models in text classification,\" "), ref("arXiv preprint", { italics: true }), ref(" arXiv:2406.08660, 2025.")],
  [ref("\"From complaint narratives to monetary relief: a hybrid machine learning framework for CFPB consumer complaints,\" "), ref("arXiv preprint", { italics: true }), ref(" arXiv:2606.22664, 2026.")],
  [ref("F. Pedregosa et al., \"Scikit-learn: machine learning in Python,\" "), ref("Journal of Machine Learning Research", { italics: true }), ref(", vol. 12, pp. 2825–2830, 2011.")],
  [ref("Scikit-learn developers, \"Metrics and scoring: quantifying the quality of predictions,\" scikit-learn user guide, sec. 3.3. [Online]. Available: https://scikit-learn.org/stable/modules/model_evaluation.html")],
  [ref("U.S. Bureau of Labor Statistics, \"Occupational employment and wage statistics, May 2025: depository credit intermediation (NAICS 5220A1),\" 2026. [Online]. Available: https://www.bls.gov/oes/")],
  [ref("Google, \"Gemini API pricing,\" Google AI for Developers, accessed 16 Nov. 2026. [Online]. Available: https://ai.google.dev/pricing")],
  [ref("B. Efron and R. J. Tibshirani, "), ref("An Introduction to the Bootstrap", { italics: true }), ref(". New York, NY, USA: Chapman and Hall, 1993.")],
  [ref("J. Cohen, \"A coefficient of agreement for nominal scales,\" "), ref("Educational and Psychological Measurement", { italics: true }), ref(", vol. 20, no. 1, pp. 37–46, 1960.")],
]));

// ============================ WRITE ============================
const doc = buildDoc(front, body);
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("/home/claude/ieee/IEEE_Complaint_Routing.docx", buf);
  console.log("written:", buf.length, "bytes");
});
