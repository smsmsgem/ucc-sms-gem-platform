# Preliminary source audit

## Verified structure

Original app: **My Medical School · Academic Command Centre**, V47.9, by Josephine Jessica Ackah (source and manifest credit). Supplied archive: `my-medical-school-netlify-pwa-fix-4.zip`.

- `index.html`: about 770 KB and 3,496 lines; monolithic embedded CSS, HTML and JavaScript. Responsive desktop sidebar and mobile navigation exist. Multiple definitions and successive version-specific patches make maintenance risky.
- `manifest.webmanifest`, `sw.js`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon.svg`: installable standalone PWA structure and static caching.
- Browser state is serialized through localStorage under `pbl-command-centre-v2`; files are stored in IndexedDB; export/import supports a backup format including library files.
- Default profile contains the original author's name/preferred name and must not be carried over into new accounts. No existing backend/package configuration was present in the archive.
- Browser-side notifications/reminders exist; reliable cross-device or closed-app reminders need a backend and intentional delivery design.
- External links/resources and CDN-loaded dependencies exist (including Google Fonts and PDF-related tooling). Audit third-party usage, CSP, and file processing.
- Static inspection only: no runtime walkthrough, security penetration test, or data migration performed. Validate each flow and classify as working/partial/broken before porting.

## Feature map and consolidation proposal

| Source capabilities detected | New module and ownership |
|---|---|
| Dashboard, daily briefing, priorities, to-dos, quick navigation | Home: personal overview, real data, next action |
| Classes, timetable, calendar, weekly class/group plans, academic events, countdown, exam schedule | Schedule: class/cohort calendar + personal planner; deduplicate views |
| PBL cases, meeting workflow, tasks, secretary/minutes, role rotation, role timetable, PBL field guide | PBL Workspace: group cases, roles, meeting minutes, learning objectives, tasks, templates and history |
| Academic world, academic goals, objectives, course and subject organization, modules | Academics: shared curriculum taxonomy and personal learning goals |
| Notes/notebook, library folders, books, reading progress, resource links, study guides, PDFs, visual board | Library & Notes: access-controlled file storage, shared resources, personal notes; avoid duplicative navigation |
| Study sessions, plans, timer, weekend review, spaced review, weak topics, YouTube learning | Study & Revision: unified personal learning plan and review queue |
| Past questions, past-question PDFs, exam hints, assignment and exam records | Exam Prep: original question bank, structured exam tracker, assignment centre |
| Attendance, practical log, academic performance, progress dashboards | Progress: personal logs and meaningful aggregate insights |
| Academic expenses, recurring payments | Optional personal finance module (private; lower priority, not a core exam function) |
| Settings, backup/restore, onboarding, PWA caching | Account settings, import/export, cloud sync, optional install/offline shell |

## New functionality from MedNexus concept (not a copy of its code/brand)

- Individual student accounts by verified index number + password, approved roster/registration policy, secure login, per-user progress and preferences.
- Study hub: MCQ practice, theory questions, OSCE stations; module/discipline/topic filters, modes, bookmarks, notes, revision queue, answer explanations, results and analytics.
- Admin workspace for content, cohorts/groups, members, class resources, calendar, announcements, review/publishing and operational reporting.
- Super-admin workspace for roles/permissions, administrators, configurations, audit logs, security controls and tenant/cohort oversight.
- Shared content with explicitly scoped access, private learning records, notifications, accessibility, responsive design and reliable persistence.

## Critical gaps and decisions

The original app is local single-user rather than a class-wide authenticated product. Do not blindly port the monolithic file or service worker. Write an inventory linking source features to the new routes, data models, permissions and test coverage. Propose retire/merge/retain for each feature with rationale. Confirm naming, branding, curriculum, index number format and roster/verification model with the project owner before hardcoding policies.
