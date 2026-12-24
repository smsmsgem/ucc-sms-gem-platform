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

The authenticated planner uses a blue and white home overview with a personal greeting, page search, today's agenda, outstanding work, PBL meeting/role reminders, workspace shortcuts and the medical word of the day. The shared header contains theme and notification controls; the mobile menu opens the sidebar instead of using the bottom dock. Breadcrumbs are hidden across planner pages. `lib/planner-home.js` and `lib/planner-home.css` provide this layer without changing the reference archive or private storage. Search currently finds workspace pages; reminders show today's activities and overdue personal tasks. Browser reminder permission remains opt-in. Rollback: revert the home design commit; no database changes or migrations are involved.
