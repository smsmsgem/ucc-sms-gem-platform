# Architecture

The Next.js App Router serves student and admin pages with server components and server actions. The application queries PostgreSQL through parameterized node-postgres queries. PGlite runs the same PostgreSQL migrations and queries in a single-process development/test environment. The static prototype remains under preview and the legacy app remains under reference/original.

The foundation has cohorts, approved account entries, server-side sessions, login rate buckets and personal tasks. Each approved account has one role and one cohort in Phase 1. Students can manage their own tasks. Admins can view and approve student roster entries for their own cohort. They receive a one-time activation code for verified out-of-band delivery. Public student registrations matching the approved GEM index format are approved immediately. Other valid registrations are created with pending status and denied student features until approval. Super admins can review registrations across cohorts and are provisioned by a private one-time invitation. Account recovery and administrator assignment remain separate governance decisions. Future shared resources, groups and study attempts will use separate models with explicit scope and publication state.

The app stores Argon2id password hashes, digests of high-entropy activation codes and digests of random session tokens. Activation atomically consumes an unexpired code and sets the password. Server actions check the session's current role, and task queries bind the authenticated owner. Session revocation occurs on logout. Writes use POST server actions with Next.js origin checks. Use HTTPS for hosted deployments and keep the deployment's trusted host configuration narrow.

## Database operations

Use separate runtime and migration credentials on a dedicated development database. Hosted runtime uses a pooled connection with TLS. The migration script applies numbered migrations in order using a transaction and advisory lock. It requires an explicitly designated development or approved production target for remote migrations. Seed is local-only and uses fictional accounts. The initial migration is additive. To roll back application code, retain tables and restore the previous deployment. For schema rollback after real data exists, restore or branch from a verified backup and validate integrity before switching traffic.

## Owner decisions

Confirm password recovery, admin cohort assignments, and permitted aggregate reporting before adding those workflows.
