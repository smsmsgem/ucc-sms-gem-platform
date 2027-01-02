# MCQ Bank management workspace

The UCC GEM question bank follows the MedNexus management workflow while using GEM's UI tokens, independent cohort curriculum, existing MCQ database, revision rules and importer.

- Manager: six live metric filters (all, live, draft, archived, images, assessment-only); search across the entire authorized bank, cohort/module/discipline/status/media/availability filters, sort, browser-local per-account saved views, grid/list layouts and 18-item server-side pages.
- Legacy: expandable modules and disciplines, with actual question counts and 50-item discipline pages.
- Bulk: select a page or the entire module or discipline (the latter intentionally includes all statuses, not just the currently filtered questions). Publish, draft, archive, enable practice, assessment-only, move within the same cohort, set topic and JSON export. Export limits are 1,000 questions and approximately 3 MB. Permanent deletion and blind duplication are intentionally excluded: archiving preserves assessment integrity and duplicate questions are discouraged.
- Editor: Question, Answers, Explanation, Media, Classification and Preview. Single correct answer, 2–6 distinct options; imported and manual images use the existing image validation. Saving creates a new immutable content revision. Previously captured exams and attempts retain their original revisions.
- Import: existing Universal Importer, review history, category mapping, duplicate detection and image association are unchanged. Open it from the toolbar. Assessment-only deep links continue to work.
- Authorization: role and cohort checks are performed server-side for list, export, editor, actions and bulk operations. No MedNexus database, account or question content is connected. No migration is required beyond the already-applied importer migration 012.

Rollback: revert the UI and server changes in the pull request; no schema or data migration is introduced. Existing revisions remain accessible through the previous workspace.
