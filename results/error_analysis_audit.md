# Human Audit of Gemini-Assisted Error Adjudication

45 items drawn at random (seed 20261123) from the 183 Gemini-assisted items (queue positions 21-203), hand-reviewed independently without seeing the Gemini-assisted verdict.

**Agreement: 37/45 (82.2%)**

## Self-favoring bias check

Gemini is Method B in this project, so using Gemini to help adjudicate model_wrong vs consumer_wrong verdicts is a conflict of interest. If Gemini under-reported model_wrong to protect its own model family, its model_wrong rate would be lower than the human rate on the same items.

- Human model_wrong rate on these 45 items: 15/45 (33.3%)
- Gemini model_wrong rate on the same 45 items: 19/45 (42.2%)

Gemini called model_wrong *more* often than the human reviewer, not less -- the opposite of the self-favoring pattern that was the concern. This does not rule out other forms of bias, but it does not support the specific self-favoring hypothesis that motivated this audit.

## Disagreements

| Item | Hand verdict | Gemini verdict |
|---|---|---|
| E182 | consumer_wrong | model_wrong |
| E163 | doesnt_fit | model_wrong |
| E125 | consumer_wrong | doesnt_fit |
| E052 | two_products | consumer_wrong |
| E184 | two_products | model_wrong |
| E027 | two_products | consumer_wrong |
| E022 | two_products | model_wrong |
| E096 | two_products | consumer_wrong |

Five of the eight disagreements are cases where the human reviewer judged the complaint genuinely ambiguous (two_products) while Gemini assigned it firmly to one side -- suggesting Gemini may be less willing to call a complaint ambiguous than a human reviewer, rather than evidence of favoring either outcome.
