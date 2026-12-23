# Product map

Source reviewed: the original planner HTML, web manifest, service worker, SVG and three PNG icons. The HTML's effective route dispatcher is the later `render` definition near line 2955. The isolated Chromium smoke check rendered Dashboard, My Classes, Class Notebook, Academic Library and Settings with no recovery screen. External requests and service workers were blocked. Record edits, export/import, and the other routes still need workflow-level verification. The original author credit remains with the archived files.

| Source pages and state | Decision and destination | Ownership | Phase |
| --- | --- | --- | --- |
| dashboard, daytodo, tasks, daily briefing | Merge personal to-dos into Home. Keep PBL tasks in group cases. | Student or assigned group | 1–2 |
| classes, academics, calendar, countdown, assignments, examtracker, weekly plans | Merge into Schedule and assessment tracker. Replace local reminders with server delivery. | Published cohort events, assigned group plans, private student events | 2 |
| pbl, cases, workspace, secretary, roletimetable, pblrotation, guide | Retain staged meetings and redesign case roles, objectives and minutes for collaboration. | Assigned group. Scoped admin publishes templates. | 2 |
| academicworld, subjects, subject, resources | Consolidate curriculum and course resources around module, discipline and topic. | Scoped admin authors. Enrolled cohort reads published versions. | 2–4 |
| questions, past-question PDFs, exam hints, revision | Redesign as original MCQ, theory and OSCE paths with draft, review and publication. Review redistribution rights separately for anything uploaded. | Cohort reads published items. Attempts and notes are private. | 3 |
| notebook, library, studyguide, visualboard | Merge notes and resource discovery. Defer visual board until its workflow is confirmed. | Student notes/files private. Published curriculum resources cohort-scoped. | 4+ |
| learning, study, weekend, youtube, weaktopics, goals | Merge learning logs and review queues. Defer external video curation and optional goals. | Personal. Curated links may be cohort content. | 4+ |
| progress, performance, attendance, practicallog | Retain evidence-based personal progress and logs. | Student. Aggregate admin metrics require explicit approval. | 4 |
| finance, recurring payments | Defer as an optional private feature. | Student | Later |
| settings, backup, manifest, service worker | Redesign account settings and staged import. Defer installation and offline support until auth is stable. | Student with explicit import approval | 4–5 |

## Data and migration risks

The HTML uses localStorage key `pbl-command-centre-v2` and IndexedDB for bookshelf files. Export produces a version 2 `ucc-sms-backup` JSON wrapper with base64 PDFs. Import also accepts a legacy raw object, overwrites current state and can clear existing PDFs before a later restore step fails. The default profile includes the original author's identity. Reject unsupported formats in the new app, stage a dry run, validate records and attachments, resolve ownership explicitly, exclude the default profile and require confirmation before any writes. Make commits atomic or track resumable attachment staging.

The legacy service worker caches navigations and same-origin resources. Keep it outside the new app's runtime. Replace browser timer/reminder assumptions before promising delivery. Review HTML assembled through innerHTML, external fonts, PDF tooling and links before reusing any content. Treat attachments, notes and minutes as private by default, since backups can include personal data.

## Redesigned planner workspace

The authenticated workspace provides a directory of the redesigned original planner pages. Home covers dashboard, daily briefing, and personal day to-dos. Schedule includes timetable, classes, assignments, exams, and countdowns. PBL includes the case journal, case workspace, calendar, both role tools, secretary minutes, research tasks, and the field guide. Learning includes modules, subjects, notes, library, resources, study guides, visual board, study plans and timer, study together, revision, past questions, exam preparation, video learning, and weekend review. Progress includes goals, weak topics, attendance, practicals, performance, and academic finance. Settings and backup have dedicated pages.

These are individual planner records. Group publication, recurring-event automation, native PDFs, the legacy backup format, and offline synchronization require separate workflows. The new backup exports and restores personal planner entries and personal tasks.
