# UCC SMS GEM Platform

An independent, mobile-first academic and examination-preparation web application for UCC SMS GEM. The working name and interface identity are provisional.

## Current state

The initial responsive interface prototype is live at https://ucc-sms-gem-platform.vercel.app/. It contains fictional sample data and in-memory task interactions only. It has no live student authentication or database connection yet.

- `preview/index.html`: current static demo. Serve only the `preview/` directory.
- `reference/original/`: original medical-school planner supplied for redevelopment, retained with its original author credit and public redistribution authorization. This is a functional reference, not production runtime.
- `REFERENCE_AUDIT.md`: feature inventory, consolidation proposals and risks.
- `AGENTS.md`: product, engineering, privacy, and delivery requirements.
- `CODEX_START.md`: first development task.
- `DEPLOYMENT.md`: hosting and connection information.

## Next development step

Open Codex Cloud, select this repository (`smsmsgem/ucc-sms-gem-platform`), and paste the task in `CODEX_START.md`. Start with the feature audit, then build a real Next.js App Router / TypeScript foundation with secure index-number login, scoped student/admin/super-admin authorization, Neon PostgreSQL migrations on a development database branch, and the first tested end-to-end persistence flow. Keep existing prototype behavior available while rebuilding, and configure Vercel for Next.js when ready.

The project uses Vercel, GitHub and the designated Neon MedSchool project. Do not use the MedNexus repo, credentials, user records, or branding. Do not commit credentials, patient information, student personal data, or backups. Use fictional test data and protected environment variables. Public source code does not grant access to private application data or administrative capabilities.

Read AGENTS.md for detailed requirements before implementation.

## Phase 0 and Phase 1 development

See [product map](docs/product-map.md), [architecture](docs/architecture.md), [backlog](docs/backlog.md) and [local development](docs/development.md).

## Original planner after sign-in

Approved accounts now open the archived ZIP planner at `/planner`. Its HTML, UI, and feature code come from `reference/original/index.html`. The server adapter adds session protection, original asset URLs, and account controls. Student planner data stays in the browser in per-account localStorage and IndexedDB namespaces. Use the original planner's Backup & Restore to move it to another device. Existing server-side records from earlier releases remain available through the previous workspace routes. The previous dashboard is at `/previous-dashboard`; old `/dashboard` bookmarks open the original planner.

The original archive remains credited to Josephine Jessica Ackah. The old service worker is excluded from the signed-in response so it cannot cache protected content.
