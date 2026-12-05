**To:** Head of Complaints Operations
**From:** Shaik Wajid Ali, MAIB, SP Jain School of Global Management
**Date:** 24 November 2026
**Subject:** Routing written complaints: train our own classifier or use an AI model?

**Recommendation.** Label about 2,000 past complaints and train a simple classifier on them. It sends more complaints to the right product team than either AI model tested, and once trained it costs almost nothing to run.

**What we tested.** On the same 2,000 real US consumer complaints, we compared a simple classifier trained on labelled past complaints with two Google Gemini AI models that need no training: a cheap one (Flash-Lite) and a stronger one (Flash).

| | Complaints routed correctly | Running cost per 1,000 complaints |
|---|---|---|
| Our classifier, 2,000 labels | 84% | close to $0 |
| Our classifier, 100,000 labels | 87% | close to $0 |
| Stronger AI model (Flash) | 83% | about $0.91 |
| Cheaper AI model (Flash-Lite) | 76% | about $0.23 |

At 2,000 labels the classifier **matches** the stronger AI model rather than beating it: one of our three trial runs at that size came in just below it. The classifier's clear and reliable lead is measured at 100,000 labels, where it came out ahead of both AI models in every one of 10,000 reshuffled re-runs of the test. Labelling more than 2,000 complaints buys a wider margin, not a different answer.

**What it costs.** Labelling 2,000 complaints takes about 25 staff hours: about $614 at a US customer-service wage, or about $1,200 at a compliance-officer wage. That is a one-off cost. The same $614 would pay the stronger AI model to route about 674,000 complaints, and its price is due to double on 1 January 2027.

**The one caveat: rare complaint types.** For product types that make up only a small share of complaints, the classifier and the stronger AI model are close. The AI model is slightly ahead, but not by a margin we can rely on. If getting rare types right matters especially to this bank, test both on a sample of our own complaints before committing.

**About the labels.** When we checked complaints where a model and the customer's own label disagreed, about a third of the time the customer had picked the wrong category. Both approaches are therefore somewhat more accurate than the figures above suggest. The ranking does not change.

**Limits.** These are US complaints, US product categories and US wages. Our own mix of complaints, language and staff costs will differ, which is another reason to run a short trial on our own data.

**Decision rule.** For a category with more than about 2,000 labelled examples, use the cheap classifier. For new categories with no labelled history, use the AI model until enough are labelled; for rare categories, test both first. The break-even point is about 2,000 examples, at a one-off labelling cost of about $307 per 1,000 complaints labelled, against about $0.91 per 1,000 complaints routed by the stronger AI model.
