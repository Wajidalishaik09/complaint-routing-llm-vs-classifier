# Sources

## Supervisor-provided (Dr. Debashis Guha)

1. **CFPB Consumer Complaint Database Narratives Archive** — the data.
   https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/
   20 ZIP exports, Dec 2011 – 14 Aug 2026. Using the six monthly files
   Mar–Aug 2026 (CCDB_Export_16 through 21).

2. **CFPB structured data and field reference** — field definitions.
   https://cfpb.github.io/api/ccdb/fields.html
   Defines 15 structured fields: Date received, Product, Sub-product, Issue,
   Sub-issue, Company public response, Company, State, ZIP code, Tags,
   Submitted via, Date sent to company, Company response to consumer,
   Timely response?, Complaint ID.
   NOTE: does NOT list the Product category values, and does not include the
   narrative field (that reference covers structured data only).
   => The authoritative category list for the Method B prompt is taken from
      value_counts() on the downloaded data, spelled exactly as it appears
      there, because Method B is scored on exact-match category names.
      Recorded as a decision in notes/decisions.md.

3. **Report on the August 2026 end of narrative publication** — context for
   why the archive exists and why the data ends 14 Aug 2026. Cite in the
   report's Data section and in Limitations (the dataset is now closed, so
   results cannot be refreshed with newer complaints).

## Methods references (to cite in the report)
- scikit-learn, TfidfVectorizer documentation
- scikit-learn, Classification metrics user guide, section 3.3.2
- scikit-learn, Common pitfalls: data leakage
- Provider API pricing page — record the date observed, screenshot saved to results/
