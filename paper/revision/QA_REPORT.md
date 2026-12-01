# Research artifact verification

Date: 13 October 2026.

## Numerical checks

- Experiment completed across 126 configurations and 2520 seed-level rows.
- Seven categories of sampler, inference-invariance, metric-bound and fixture checks passed.
- A second complete execution produced a byte-identical `seed_metrics.csv`.
- Seed CSV SHA-256: `d73278a9e05472fa2a5345d1697077b8114f138136b252046cdf04a2be1e7f53`.
- Aggregate means were checked against the 20 seed-level records for every configuration.
- The recorded experiment source hash matches the current experiment file.
- The abstract has 226 whitespace-delimited words. The expanded manuscript has approximately 4776 words, including tables and references.
- All 11 bibliography entries are present; no TODO, CITE-CHECK or unexpanded table/figure markers remain in the expanded manuscript.

These are artifact checks, not independent peer review or a guarantee of scientific validity.

## Rendering

- Final readable deliverable: `Food4All_Research_Manuscript.pdf`, 10 A4 pages.
- Rendered through ReportLab from `Food4All_Research_Manuscript.md`, then rasterized through bundled Poppler.
- All ten pages were visually inspected. Table column widths and caption classification were corrected and the document was rendered again. Figures, captions, references, page numbers and tables are readable without clipping or overlap in the final rendering.
- Figures are supplied as original vector PDFs and 300 dpi PNGs. They are programmatic plots of this study's results.
- Poppler emitted generic Symbol/ArialUnicode display-font warnings. Visual inspection found no missing glyphs in the delivered manuscript, whose mathematical expressions are written in plain text.

## Word limitation

The required packaged `render_docx.py` was attempted, but LibreOffice was not installed. Native Word automation initially returned access denied; an elevated attempt did not finish and was interrupted. Consequently, no generated DOCX is represented as visually verified or as the delivered final document. An editable Markdown source is provided alongside the verified PDF. The Word files are working artifacts only and are excluded from the deliverable ZIP.

## Scope

- The old manuscript and application source were preserved.
- No live Supabase data was changed, no manuscript was submitted and no external party was contacted.
- Publication strategy and remaining research gaps are documented separately.
- Author identity, affiliations, co-author order, funding and competing interests remain for human confirmation.
