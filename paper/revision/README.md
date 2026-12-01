# Food4All research revision

This package narrows the original paper to a reproducible study of repeated venue disclosure and spatial discovery. The old paper is preserved in the parent directory.

## Read first

- `Food4All_Research_Manuscript.pdf`: visually verified manuscript for reading.
- `Food4All_Research_Manuscript.md`: expanded manuscript with measured tables.
- `REVIEW_AND_PUBLICATION_PLAN.md`: Hinglish review of the old paper, journal direction and remaining evidence gaps.
- `SOURCES.md`: source access and verification record.

This is a manuscript for author/supervisor review. It is not submitted, accepted, externally peer-reviewed or certified as publication-ready. Authorship, affiliations and personal declarations await confirmation. No human review is falsely asserted.

## Reproduce the study

Use Python 3.12 and NumPy 2.3.5 (the recorded run used Python 3.12.14).

```powershell
python paper/revision/experiments/disclosure_benchmark.py
```

The script has no network calls or credentials. It generates its own synthetic venue layouts and overwrites only files under `paper/revision/results/`. Results include 126 configurations, 20 network seeds each and 200 target/query trials per seed. Some mechanisms intentionally share observations. The exact-coordinate utility and grid tie checks, radial distribution checks and memoization checks run automatically.

`seed_metrics.csv` is the primary numeric output. `summary.csv` and `summary.json` contain mean values and descriptive 95% seed-bootstrap intervals. `metadata.json` records the seeds, versions, source hash and check outcomes. Runtime seconds are diagnostic, not a performance benchmark. Regenerating after code changes requires rebuilding the manuscript and rechecking every numerical claim.

## Rebuild the document

The builder uses python-docx and ReportLab, and rasterizes its vector figures with Poppler. Its Poppler path points to the available Windows Codex runtime and must be adjusted on another machine.

```powershell
python paper/revision/build_manuscript.py
```

`manuscript.md` is the editable prose source; measured tables and figure markers are expanded by the builder. `figures/` holds original plots as vector PDF and high-resolution PNG. The figures contain no generated illustrations or third-party images.

On Windows with working Microsoft Word automation, `export_word.ps1` can convert this manuscript from DOCX to PDF through Word. The packaged LibreOffice-based renderer was unavailable on the task machine, and the Word fallback did not complete. The delivered PDF was built with `build_pdf.py` using ReportLab. Generated DOCX files remain unverified working copies and are not the validated deliverable. Use the Markdown source for edits; see `QA_REPORT.md` for output status.

## Interpretation limits

These are synthetic spatial-component results. They do not measure Indian cities, volunteer behaviour, routing, recovered meals or real deployment security. The noise mechanisms are benchmark alternatives; they were not installed in the Food4All app. Source inspection found access-path concerns requiring a separate isolated database audit before privacy claims about deployment.
