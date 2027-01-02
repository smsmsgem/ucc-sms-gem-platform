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

## Saint Alice class schedule

Admins publish cohort announcements, lectures, tutorials, practicals, assignments, and exams from Admin Console → Class publishing. The signed-in Home shows the current week's shared and private schedule plus class announcements. Schedule supports week navigation, private events, and weekly class recurrence, all in Ghana time. Dated items in the original personal planner remain accessible through Workspace. Today and Tomorrow labels are in-app reminders.

The deployment uses additive migration `004_class_schedule.sql`. Apply it before releasing the new pages and ensure the runtime role can read, insert, and update the table. Rolling back the web deployment retains publication and private event records.

## Saint Alice collaborative PBL

Cohort admins create groups and assign active students by index. Members open cases, work through opening, research, review and closure, and capture objectives, research tasks, and secretary minutes. The group calendar holds meetings, study sessions, and dated chair and secretary rotations. A group-only text export includes meeting minutes. The original personal PBL planner and field guide remain available under Workspace. Plain-text case and minute inputs are intended for fictional or de-identified academic cases.

Apply additive migration `005_pbl_groups.sql` before deploying the group workspace. A web rollback retains group membership and case records.

## Saint Alice course library

Cohort admins create public-to-cohort courses under modules and can publish authorized materials. Students keep private course notes, objectives, guides, links, past questions and diagrams alongside class materials. Library attachments accept PDFs, PNGs and JPEGs through 3 MB and are stored in Neon for this release. Downloads always check cohort or owner access. Private readings support folders and saved completion percentages. The personal learning planner remains linked from Courses.

Apply additive migration `006_course_library.sql` before release. Web deployment rollback preserves course and attachment records.

Image diagrams support private pen, highlight, and label marks that can be saved and exported as PNG. Shared diagrams retain separate annotations per student. Deploy this with additive migration `007_diagram_annotations.sql`.

## Saint Alice academic progress

Students track completion of published cohort assignments privately. Exam results and resit outcomes feed a weighted score based on the latest recorded attempt per assessment. Attendance records use explicit statuses and exclude excused sessions from the attendance denominator. The finance view shows private one-off and monthly GHS expenses. Recording a recurring payment advances one scheduled month and flags overdue items in the app. Practical logs, goals and weak topics stay available from Progress.

Deploy additive migration `008_academic_progress.sql` before this release.

## Legacy migration and installation

Backup and restore recognizes the original planner’s `ucc-sms-backup` version 2 envelope. A local preview lists supported personal records and skipped content before any write. The user confirms ownership, and imported text or links go to the current account’s personal planner. Profile details, settings, and embedded files are excluded. Re-upload needed files into a course library where appropriate.

The installable Saint Alice shell caches only its offline help page, icons, and versioned scripts, styles, and fonts. Authenticated pages, uploads, file downloads, and private data require a live connection.

### Home and navigation design

The authenticated planner uses a blue and white home overview with a personal greeting, page search, today's agenda, outstanding work, PBL meeting/role reminders, workspace shortcuts and the medical word of the day. The shared header contains theme and notification controls. A five-button rounded mobile dock links Home, Schedule, Study and PBL, with More opening the sidebar. The sidebar can be collapsed on desktop. Breadcrumbs are hidden across planner pages. `lib/planner-home.js` and `lib/planner-home.css` provide this layer without changing the reference archive or private storage. Search currently finds workspace pages; reminders show today's activities and overdue personal tasks. Browser reminder permission remains opt-in. Rollback: revert the home design commit; no database changes or migrations are involved.


### Palette and navigation refinement

- A single palette controller (`lib/planner-theme.js`) replaces the old gender-based appearance options. Light: Blue, Teal, Lavender. Dark: Midnight, Deep teal, Charcoal. Palette choices persist in the signed-in planner's existing private settings and apply to all planner routes, inputs and dialogs without rebuilding unsaved forms. Existing dark preferences map to Midnight until a palette is chosen.
- Sidebar groups: Your day (Home, Schedule, Tasks & deadlines), Learning (Study, Class notes, Library & subjects), Class & progress (PBL, Progress, Personal planning). Related tools are available in section tabs, and workspace search includes their names. Profile appears above the role-restricted Admin Console; Settings and Sign out follow. The old footer slogan and credit are removed from the sidebar; original attribution remains in the source archive and audit.
- Desktop collapse persists in private settings. Phones and tablets use a focus-contained drawer with Escape/backdrop dismissal, and a rounded five-button dock. Context tabs scroll within their own area on small screens.
- Real, locally served Pexels photography decorates agenda, priorities, PBL and workspace shortcuts. Source/photographer/license records are in `public/images/home/CREDITS.md`. The word card uses a solid palette colour with the pronunciation beside the term, followed by its definition and relevance.
- No database changes. Revert this refinement commit to restore the earlier layout; existing records remain intact.

### Compact daily check-in

The first-login check-in now uses the active palette and a compact 440px dialog. It shows the next PBL meeting and role, plus the first three pending research tasks, personal to-dos and assignments ordered by due date. Completed work is excluded. The greeting, decorative symbols, introductory paragraph, role advice and footer explanation are removed. Open briefing remains the primary action, with Hear briefing and Later underneath. View tasks opens the task section. Existing briefing/listening actions remain in use; no new audio generation or database changes are introduced. Revert this change to restore the previous check-in.


### Photo-card actions and compact headers

The agenda, attention and PBL cards use full-colour photographs with a lighter gradient based on the selected palette. Headings and card text are unboxed; only the bottom action buttons use themed pills. Dark palettes retain the approved 92%/78%/18% gradient. Light palettes keep a soft reading area on the left and fade to fully transparent at 86% of the card width, leaving the right-hand photo clear. Agenda and attention each end with View all →; their add controls are removed from Home. PBL has one Open PBL → link instead of the duplicated top link, with role briefings retained when a meeting is scheduled. The theme control uses a palette symbol. App and sidebar headers share a 64px baseline. The hamburger is hidden whenever the sidebar is expanded; its close control restores the hamburger. Admin Console has a shield emoji, hidden from its accessible name. No storage or database changes.


### MCQ Exam Prep

A server-persisted Exam Prep workspace offers Trial, Exam, Review and Live Assessments. The focused runner saves selections immediately, restores queued selections after same-tab refresh, and waits for pending saves before submitting. Question, answer options, and explanations have separate cards with a responsive navigator and equal footer controls. Live Assessments is a dedicated sidebar workspace for upcoming, open, and past exams with attempts/rules and personal results; the home dashboard shows currently open assessments and refreshes the feed automatically. Super administrators can monitor across cohorts without creating cross-cohort student attempts. Admin Console contains reviewed Word/PDF/text imports, versioned Question Bank authoring and publication, practice eligibility, manual or automatic live scheduling, module/discipline and imported-set selection, fixed question sets, closure, manual result release, participant-level analytics and scoped PDF export. Current sign-in, cohort scope and the original planner remain in use. See `docs/exam-prep.md` for document format, timing, privacy, migration and rollback details. Theory and OSCE are outside this release at the owner's request.
