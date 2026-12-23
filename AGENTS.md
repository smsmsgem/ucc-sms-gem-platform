# Engineering instructions — UCC SMS GEM student platform

## Mission and scope

Build an original, production-oriented medical school web application for UCC SMS GEM that supports an entire class and can scale to future cohorts. The existing student-developed planner is an authorized functional reference, not the desired design or runtime architecture. Use the study-workflow ideas from MedNexus to create a **separate** application and a new question bank; do not reuse or connect MedNexus branding, proprietary source, content, data, database, accounts, or secrets. Keep the working product name configurable until the owner selects an official name.

Design a mobile-first responsive web app with a genuine desktop experience, not a native phone application. Support both phone browsers and laptops. Add installable PWA capabilities only once the authenticated experience is stable.

## Reference handling

Read `REFERENCE_AUDIT.md`, then inspect all the files in `reference/original/` and confirm the preliminary map. Do not run the old service worker or serve this folder from a production public directory. The original reference was authorized for public redistribution; preserve original credits, do not deploy its old assets as the new interface, and never publish student data. Keep the reference separate from new source. The source uses localStorage and IndexedDB; implement a staged, opt-in, validated migration for existing personal backups, including explicit mapping of ownership, supported schema versions and user confirmation. Never silently import the author's default profile or another user's data.

## Technical architecture (recommended stack; justify alternatives)

- Next.js App Router, TypeScript, React, Tailwind CSS, Lucide icons; select compatible supported versions and lock dependencies. Prefer server components where appropriate and client components only for interactive features.
- Neon PostgreSQL, with a typed migration-capable ORM/query layer (choose after repo review); normalized schema, transactions and referential constraints. Explicitly separate migration and app runtime connections. Avoid raw dynamic SQL. Use a pooled connection for serverless runtime when appropriate.
- Vercel for deployment with development/preview/production separation; GitHub public repository for source and CI; keep all credentials, student information and private backups outside Git. Feature branch or PR workflow; never overwrite main or deploy production before explicit approval.
- Use a mature authentication/session implementation with secure server-side verification, strong password hashing, HTTP-only secure cookies, session expiry/revocation, login throttling, generic auth errors and CSRF protections as appropriate. Never store passwords in plain text or expose secrets to the client.
- Server-enforced authorization across pages, route handlers, server actions, and DB access; deny by default. Scope queries and writes to the authenticated user or authorized cohort/group; do not rely on hidden controls or client-provided role/user IDs. Prevent IDOR and cross-cohort leakage. Private user notes, study logs, scores and finance records are not readable by default by another student or admin. Minimize operational data admin can see; explicitly define permitted aggregate reporting.
- Add validation (e.g. Zod), safe rich text rendering, file validation/size/type restrictions, private object storage with signed short-lived access where appropriate, sanitization, CSP/security headers, rate limiting, audit logging and tested error handling. Do not place real student info or patient-identifiable data in demos or question content.
- No service-worker caching of authenticated HTML, API responses, private files, tokens, or personally identifiable records. Cache versioned static app assets only initially. Add a carefully designed opt-in offline workflow later.
- Baseline accessible UI: semantic HTML, keyboard/focus support, readable contrast, touch targets, safe-area insets, user-respecting motion, empty/loading/error states, screen reader labels.
- Establish lint, type check, unit/integration and E2E tests, CI, versioned schema migrations, env example with placeholders, reproducible seed of fictional data, documented backups and recovery. Print no credential values in logs.

## Roles and identity

1. Student: unique normalized index-number login, password, profile/cohort/group, personal progress and study workspace; read published cohort resources; participate in assigned PBL group.
2. Admin: scoped management of assigned cohort(s), roster/approvals, curriculum, groups, announcements, timetable, resources, content review and publishing; no self-escalation or unrestricted access to private student records.
3. Super admin: administer roles/admin assignments, cohort configuration, content policies, system health and audit trail. Establish the first super admin using a secure, one-time bootstrap process. Never include a production default password, hardcoded admin index, or role picker granting privilege on registration.

Define student eligibility with owner before enabling open registration. Recommend approved roster or invite activation, unique index validation, and secure reset/identity verification. Allow suspension, session revocation, profile changes and controlled account deletion. Log administrative actions without sensitive contents. Make scope and role distinct.

## Product and information architecture

### Student
- Home: today's timetable, deadlines, tasks, active PBL case, next revision and study progress with meaningful actions.
- Schedule: shared class calendar/timetables, personal events/tasks, deadline and assessment tracking; optional import with preview and correction.
- PBL: group cases, meeting stages, learning objectives, role rotation/assignments, secretary minutes, task tracking and case archive. Explicit collaboration scope.
- Study Hub: three entry points (MCQ Practice, Theory Questions, OSCE Stations). Common module > discipline/topic > question selection flow where suitable. MCQs with answer options, timed/untimed sessions, grading and rationale; theory with prompt, model answer, optional self-assessment/rubric; OSCE with scenario, instructions, checklist and timer. Persist attempts, bookmarks, personal notes, flagged items, revision queue and progress. Original licensed/owner-provided educational content only; store version and publication state to keep attempt history reproducible.
- Library/Notes: shared curriculum materials, books/resources and ownership/scoping, personal notes, searchable subjects/modules and safe upload.
- Progress & revision: study history, weak-topic summaries, spaced/review queue, practical/attendance logs, exam/assignment tracker. Do not present fabricated insights or clinical advice.
- Settings/profile, announcements, notification preferences; later optional personal academic goals, visual board, weekend learning and personal finance.

### Admin & super admin
- A role-specific navigation and dashboard with accurate data.
- Student roster/import with validation/preview, groups, cohort scopes and status changes.
- Curriculum (year/semester/module/discipline/topic), timetables, class notices, resources and PBL templates.
- Question authoring, versioning, validation, draft/review/publish/archive, bulk import with dry-run, MCQ/theory/OSCE management; content review and source attribution.
- Relevant aggregate insight and export with permission checks; user lifecycle and access logs.
- Super admin governance: administrator assignments, permission boundaries, organization/cohort config, audit events, system integrity and feature flags. No unaudited destructive actions.

## UI/UX direction

Create an original visual identity: polished modern medical-academic product with calm neutrals and a restrained deep teal/slate accent (a provisional starting direction), accessible typography, clean hierarchy, purposeful spacing and compact but comfortable cards. Do not reproduce the original pink/coral UI or any proprietary interface. Use consistent components, meaningful labels and no decorative filler. Mobile navigation: Home, Schedule, Study, PBL, More (or a justified alternative), with focused flows and no crowded nested navigation. Desktop: responsive sidebar and workspace, with contextual headers and efficient tables. Admin desktop uses a distinct data-focused shell and functional mobile fallback. Build reusable tokens/components for input, button, cards, tables, tabs, status, toast, modal, skeleton and error state. Show live/seed data clearly labeled and do not hardcode false metrics.

## Core schema outline (refine in Phase 1)

organizations/cohorts, student roster, users, membership/role assignments, sessions (or auth-managed), subjects/modules/disciplines/topics, groups/group memberships, timetable events, assignments, personal tasks, announcements, PBL cases/meetings/objectives/roles/minutes, resources/files, notes, question sets/questions/options/model answers/station checklists, content revisions/publication status, practice sessions/attempts/responses/results, bookmarks/review items, study sessions, progress and optional academic logs, notification preferences/events, audit entries. Scope data appropriately; no needless multi-tenant complexity but keep future cohort isolation explicit.

## Phased delivery

Phase 0 — Baseline: inspect reference, verify functional workflows where feasible, catalog routes/features, source/data/logic dependencies, migration/security risks; identify merges and priorities. Write docs/product-map.md, docs/architecture.md and a phased backlog. Establish acceptance criteria. Confirm unresolved decisions with the owner.
Phase 1 — Foundation: create Next.js scaffold, design system, responsive student/admin shells, schema migrations, secure authentication, role/cohort isolation, fake seed data, CI/tests and environment documentation. Implement one complete vertical slice: roster-approved student activation/login -> dashboard -> personal task persistence -> logout, plus restricted admin roster management with tests. No production DB mutation or deployment.
Phase 2 — Academic operations: shared schedule/timetable, individual tasks, notifications/announcements, PBL groups/workspaces, role rotation and minutes. Test shared versus personal ownership and calendar imports.
Phase 3 — Exam preparation: original MCQ engine then theory and OSCE, curriculum and content editor/import/review/publish, practice attempts, revision and progress; test scoring, attempts, authorized content and boundaries.
Phase 4 — Learning/resource system: personal notes and libraries, private uploads, study timer, weak topics, spaced revision, tracking and validated opt-in legacy backup migration. Decide remaining features with owner.
Phase 5 — Stabilization and release: full end-to-end tests across student/admin/super-admin, accessibility, mobile/desktop UI, security/privacy checks, performance, backup and rollback, preview deployments, PWA shell, release checklist and owner-approved production cutover.

## Definition of done for each phase

- Implement real working UI and backend where required; no fake persistence or dead actions disguised as completed work.
- Validate desktop and mobile widths, loading/empty/error states, keyboard accessibility and core flow.
- Run lint, type check, tests and production build; state actual results and any skipped check. Fix significant failures.
- Provide migration notes and rollback plan; safe seed data; no committed .env secrets. Never run destructive DB operations or production migrations without permission. Work on a development branch, report exact changes and remaining decisions.
- Keep feature map current. Do not declare full parity or release-readiness until verified. Phase 1 is foundation, not deadline to build all functions.
