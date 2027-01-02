# Universal MCQ importer

The Question Bank uses the MedNexus explicit-tag, source-preserving import workflow adapted to GEM's own normalized courses, cohort permissions and immutable revisions. No MedNexus database, account or keys are connected.

## Format

A document can contain multiple modules and disciplines. `MODULE:` changes the module; `DISCIPLINE:`, `SUBJECT:` and `TOPIC:` change the discipline. Names match existing courses in the selected cohort, ignoring case and surrounding spacing. Unknown or ambiguous categories remain in review; no courses are automatically created. The optional fallback course sets missing categories and (for a super administrator) the cohort. Explicit tags take priority. Questions are numbered, with A–F choices, Answer/Key and Explanation/Rationale lines. Missing or conflicting answers are flagged, never generated.

Word, PDF, UTF-8 text, Markdown, and a JSON array in MedNexus or GEM format are accepted. Limits: 3 MB source file (serverless request limit), 200,000 extracted characters, 1,000 questions, 50 images and 3 MB of decoded image data per source. Scanned PDFs require OCR beforehand. Embedded Word images are matched with markers; PDF images are extracted by page and must be selected explicitly at review. The document's text is not sent to any third-party AI by default; administrators can copy the formatting prompt to prepare permitted content externally.

## Review and publish

Review is stored in the authenticated administrator's cohort-scoped import history. A source hash including fallback/cohort and assessment mode restores the previous review on re-upload. Valid items can be saved in document order in groups of 25 within a transaction, or corrected/saved separately. Missing categories, invalid/duplicate answers, duplicates (normalized stem plus sorted choices within course), and unconfirmed image associations undergo individual review. The import-position constraint prevents re-saving an item. Publishing is explicit; assessment-only imports still honor the practice setting. Images live on the immutable revision and are captured in attempt snapshots, without exposing keys to learners before feedback is allowed.

## Deployment

Apply additive migration `db/012_mcq_import_media.sql` using the regular migration process before deploying the new code. It adds only `mcq_imports.metadata` and `mcq_revisions.images`, each with a non-null JSONB default. Existing records and revisions remain intact. Roll back the application to the previous commit if needed; leave the additive columns and any uploaded media intact. Do not drop columns containing imports.

## Limits and future work

A failed file extraction is retried by uploading again; already staged reviews are durable. Unlike MedNexus's remote AI relay, parsing locally needs no external provider or API key. Source preparation can use the copyable formatting prompt. Complex scanned, vector-only or encrypted PDFs may require a text export or manual document preparation; raster images are supported. Large media files should be split into smaller uploads.
